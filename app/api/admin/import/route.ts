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
      // Очищаем номер недели от возможных пробелов или текста
      const weekStr = String(r.week || "").replace(/\D/g, "");
      const weekNum = parseInt(weekStr);
      
      // Очищаем имя
      const userName = String(r.userName || "").trim();

      // Пропускаем строки, где нет недели или имени
      if (!weekNum || !userName) continue;

      const key = `${userName}_${weekNum}`;
      if (!grouped[key]) {
        grouped[key] = { userName, week: weekNum, tasks: [] };
      }
      
      // Маппинг статусов
      let status = "IN_PROGRESS";
      const st = String(r.status || "").toLowerCase();
      if (st.includes("сделано") || st.includes("выполнено") || st.includes("завершено")) {
        status = "DONE";
      } else if (st.includes("стоп") || st.includes("отменено")) {
        status = "STOPPED";
      }

      // Очищаем количество
      const qtyStr = String(r.quantity || "1").replace(/\D/g, "");
      const qty = parseInt(qtyStr) || 1;

      grouped[key].tasks.push({
        projectLabel: String(r.project || "").trim(),
        quantity: qty,
        note: String(r.note || "").trim(),
        docType: String(r.docType || "").trim(),
        status,
      });
    }

    // Записываем в БД
    for (const key in grouped) {
      const { userName, week, tasks } = grouped[key];

      // Ищем сотрудника (или создаем)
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

      // Создаем или обновляем WeekReport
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

      // Удаляем старые задачи (если импортируем повторно)
      await prisma.taskRow.deleteMany({ where: { weekReportId: report.id } });

      // Записываем новые
      if (tasks.length > 0) {
        await prisma.taskRow.createMany({
          data: tasks.map((t: any, i: number) => ({
            weekReportId: report.id,
            projectLabel: t.projectLabel,
            quantity: t.quantity,
            note: t.note || null,
            docType: t.docType || null,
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