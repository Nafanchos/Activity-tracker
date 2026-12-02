import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { isAdminRole } from "@/lib/roles";

type ImportTask = {
  projectLabel: string;
  assignedBy: string | null;
  quantity: number;
  quantityLabel: string | null;
  note: string | null;
  docType: string | null;
  status: "IN_PROGRESS" | "DONE" | "STOPPED" | null;
};

type GroupedEntry = {
  userName: string;
  week: number;
  tasks: ImportTask[];
};

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user || !isAdminRole(session.user.role)) {
    return NextResponse.json({ error: "Доступ запрещён" }, { status: 403 });
  }

  try {
    const { rows, year } = await req.json();

    if (!rows || !Array.isArray(rows)) {
      return NextResponse.json({ error: "Нет данных" }, { status: 400 });
    }

    const grouped: Record<string, GroupedEntry> = {};

    for (const r of rows) {
      const weekStr = String(r.week || "").replace(/\D/g, "");
      const weekNum = parseInt(weekStr);
      const userName = String(r.userName || "").trim();

      if (!weekNum || !userName) continue;

      const key = `${userName}_${weekNum}`;
      if (!grouped[key]) {
        grouped[key] = { userName, week: weekNum, tasks: [] };
      }

      const docType = String(r.docType || "").trim();

      // Статус
      let status: ImportTask["status"] = "IN_PROGRESS";
      const st = String(r.status || "").toLowerCase();

      if (docType.toLowerCase().includes("отпуск")) {
        status = null;
      } else if (
        st.includes("сделано") ||
        st.includes("выполнено") ||
        st.includes("завершено")
      ) {
        status = "DONE";
      } else if (st.includes("стоп") || st.includes("отменено")) {
        status = "STOPPED";
      } else if (st === "") {
        status = null;
      }

      // Количество
      const qtyRaw = String(r.quantity || "").trim().toLowerCase();
      let quantity = 1;
      let quantityLabel: string | null = null;

      if (qtyRaw.includes("комплект")) {
        quantity = 1;
        quantityLabel = "комплект";
      } else if (qtyRaw !== "") {
        const parsed = parseInt(qtyRaw.replace(/\D/g, ""));
        quantity = isNaN(parsed) ? 1 : parsed;
      } else {
        quantity = 0;
      }

      const assignedByRaw = String(r.assignedBy || "").trim();
      const noteRaw = String(r.note || "").trim();

      grouped[key].tasks.push({
        projectLabel: String(r.project || "").trim(),
        assignedBy: assignedByRaw || null,
        quantity,
        quantityLabel,
        note: noteRaw || null,
        docType: docType || null,
        status,
      });
    }

    for (const key in grouped) {
      const { userName, week, tasks } = grouped[key];

      let user = await prisma.user.findFirst({
        where: { tenantId: session.user.tenantId, name: userName },
      });

      if (!user) {
        const dummyEmail = `import_${Date.now()}_${Math.floor(Math.random() * 10000)}@ortd.local`;
        const passwordHash = await bcrypt.hash("123456", 10);
        user = await prisma.user.create({
          data: {
            tenantId: session.user.tenantId,
            name: userName,
            email: dummyEmail,
            passwordHash,
            role: "USER",
          },
        });
      }

      const report = await prisma.weekReport.upsert({
        where: {
          userId_year_weekNumber: {
            userId: user.id,
            year: Number(year),
            weekNumber: week,
          },
        },
        update: { status: "APPROVED" },
        create: {
          tenantId: session.user.tenantId,
          userId: user.id,
          year: Number(year),
          weekNumber: week,
          status: "APPROVED",
        },
      });

      await prisma.taskRow.deleteMany({ where: { weekReportId: report.id } });

      if (tasks.length > 0) {
        await prisma.taskRow.createMany({
          data: tasks.map((t, i) => ({
            weekReportId: report.id,
            projectLabel: t.projectLabel,
            assignedBy: t.assignedBy,
            quantity: t.quantity,
            quantityLabel: t.quantityLabel,
            note: t.note,
            docType: t.docType,
            status: t.status,
            sortOrder: i,
          })),
        });
      }
    }

    return NextResponse.json({ ok: true, count: Object.keys(grouped).length });
  } catch (error: any) {
    console.error("ОШИБКА ИМПОРТА:", error);
    return NextResponse.json(
      { error: "Ошибка импорта: " + error.message },
      { status: 500 }
    );
  }
}