import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { NextResponse } from "next/server";

export async function GET(req: Request) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Не авторизован" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const year = parseInt(searchParams.get("year") || "2026");
  const week = parseInt(searchParams.get("week") || "1");

  try {
    const report = await prisma.weekReport.findUnique({
      where: {
        userId_year_weekNumber: { userId: session.user.id, year, weekNumber: week },
      },
      include: { tasks: { orderBy: { sortOrder: "asc" } } },
    });

    if (!report) {
      return NextResponse.json({
        report: { id: "new", status: "DRAFT", tasks: [] },
      });
    }

    return NextResponse.json({ report });
  } catch (error) {
    return NextResponse.json({ error: "Ошибка сервера" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Не авторизован" }, { status: 401 });

  try {
    const body = await req.json();
    const { reportId, tasks, year, week } = body;

    let targetReportId = reportId;
    
    if (reportId === "new") {
      const newReport = await prisma.weekReport.create({
        data: {
          tenantId: session.user.tenantId,
          userId: session.user.id,
          year: Number(year),
          weekNumber: Number(week),
          status: "DRAFT",
        },
      });
      targetReportId = newReport.id;
    }

    await prisma.taskRow.deleteMany({ where: { weekReportId: targetReportId } });

    if (tasks && tasks.length > 0) {
      await prisma.taskRow.createMany({
        data: tasks.map((t: any, index: number) => ({
          weekReportId: targetReportId,
          projectLabel: t.projectLabel,
          quantity: Number(t.quantity) || 1,
          note: t.note || null,
          status: t.status || "IN_PROGRESS",
          docType: t.docType || null, // <--- Изменили
          sortOrder: index,
        })),
      });
    }

    return NextResponse.json({ ok: true, newId: targetReportId });
  } catch (error) {
    return NextResponse.json({ error: "Ошибка сохранения" }, { status: 500 });
  }
}