import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Доступ запрещён" }, { status: 403 });
  }

  try {
    const { rows, year } = await req.json();

    if (!rows || !Array.isArray(rows)) {
      return NextResponse.json({ error: "Нет данных" }, { status: 400 });
    }

    const grouped: Record<string, any> = {};
    
    for (const r of rows) {
      const weekStr = String(r.week || "").replace(/\D/g, "");
      const weekNum = parseInt(weekStr);
      const userName = String(r.userName || "").trim();

      // Пропускаем строки, где нет недели или имени
      if (!weekNum || !userName) continue;

      const key = `${userName}_${weekNum}`;
      if (!grouped[key]) {
        grouped[key] = { userName, week: weekNum, tasks: [] };
      }
      
      const docType = String(r.docType || "").trim();
      
      // 1. Обработка статуса
      let status = "IN_PROGRESS"; // По умолчанию
      const st = String(r.status || "").toLowerCase();
      
      if (docType.toLowerCase().includes("отпуск")) {
        status = null; // Для отпуска статус пустой
      } else if (st.includes("сделано") || st.includes("выполнено") || st.includes("завершено")) {
        status = "DONE";
      } else if (st.includes("стоп") || st.includes("отменено")) {
        status = "STOPPED";
      } else if (st === "") {
        status = null;
      }

      // 2. Обработка количества ("комплект" и пустые значения)
      const qtyRaw = String(r.quantity || "").trim().toLowerCase();
      let quantity = 1;
      let quantityLabel = null;

      if (qtyRaw.includes("комплект")) {
        quantity = 1;
        quantityLabel = "комплект";
      } else if (qtyRaw !== "") {
        const parsed = parseInt(qtyRaw.replace(/\D/g, ""));
        quantity = isNaN(parsed) ? 1 : parsed;
      } else {
        quantity = 0; // Для отпуска или пустых задач
      }

      grouped[key].tasks.push({
        projectLabel: String(r.project || "").trim(),
        assignedBy: String(r.assignedBy || "").trim() || null,
        quantity: quantity,
        quantityLabel: quantityLabel,
        note: String(r.note || "").trim() || null,
        docType: docType || null,
        status,
      });
    }

    // Записываем в БД
    for (const key in grouped) {
      const { userName, week, tasks } = grouped[key];

      let user = await prisma.user.findFirst({
        where: { tenantId: session.user.tenantId, name: userName }
      });

      if (!user) {
        const dummyEmail = `import_${Date.now()}_${Math.floor(Math.random()*10000)}@ortd.local`;
        const passwordHash = await bcrypt.hash("123456", 10);
        user = await prisma.user.create({
          data: {
            tenantId: session.user.tenantId,
            name: userName,
            email: dummyEmail,
            passwordHash,
            role: "USER"
          }
        });
      }

      const report = await prisma.weekReport.upsert({
        where: { 
          userId_year_weekNumber: { 
            userId: user.id, 
            year: Number(year), 
            weekNumber: week 
          } 
        },
        update: { status: "APPROVED" },
        create: {
          tenantId: session.user.tenantId,
          userId: user.id,
          year: Number(year),
          weekNumber: week,
          status: "APPROVED"
        }
      });

      await prisma.taskRow.deleteMany({ where: { weekReportId: report.id } });

      if (tasks.length > 0) {
        await prisma.taskRow.createMany({
          data: tasks.map((t: any, i: number) => ({
            weekReportId: report.id,
            projectLabel: t.projectLabel,
            assignedBy: t.assignedBy,
            quantity: t.quantity,
            quantityLabel: t.quantityLabel,
            note: t.note,
            docType: t.docType,
            status: t.status,
            sortOrder: i
          }))
        });
      }
    }

    return NextResponse.json({ ok: true, count: Object.keys(grouped).length });
  } catch (error: any) {
    console.error("ОШИБКА ИМПОРТА:", error);
    return NextResponse.json({ error: "Ошибка импорта: " + error.message }, { status: 500 });
  }
}