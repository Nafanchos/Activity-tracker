import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { NextResponse } from "next/server";
import { isAdminRole } from "@/lib/roles";

export async function GET(req: Request) {
  const session = await auth();
  if (!session?.user || !isAdminRole(session.user.role)) {
    return NextResponse.json({ error: "Доступ запрещён" }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const year = parseInt(searchParams.get("year") || "2026");

  try {
    const reports = await prisma.weekReport.findMany({
      where: {
        tenantId: session.user.tenantId,
        year,
        status: { not: "DRAFT" }
      },
      include: {
        user: { select: { id: true, name: true, email: true } },
        tasks: true,
      },
    });

    const byEmployee: Record<string, any> = {};
    const byDocType: Record<string, number> = {};
    const byProject: Record<string, number> = {};
    let totalDocs = 0;
    let totalTasks = 0;

    reports.forEach(report => {
      const userName = report.user.name || report.user.email;
      if (!byEmployee[report.user.id]) {
        byEmployee[report.user.id] = { name: userName, done: 0, inProgress: 0, stopped: 0, total: 0 };
      }

      report.tasks.forEach(task => {
        totalTasks++;
        totalDocs += task.quantity;
        byEmployee[report.user.id].total += task.quantity;

        if (task.status === "DONE") byEmployee[report.user.id].done += task.quantity;
        else if (task.status === "STOPPED") byEmployee[report.user.id].stopped += task.quantity;
        else byEmployee[report.user.id].inProgress += task.quantity;

        const typeName = task.docType || "Не указан"; // <--- Изменили
        byDocType[typeName] = (byDocType[typeName] || 0) + task.quantity;

        const proj = task.projectLabel || "Без проекта";
        byProject[proj] = (byProject[proj] || 0) + task.quantity;
      });
    });

    return NextResponse.json({
      totalDocs,
      totalTasks,
      employeeStats: Object.values(byEmployee).sort((a: any, b: any) => b.total - a.total),
      docTypeStats: Object.entries(byDocType).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value),
      projectStats: Object.entries(byProject).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value),
    });
  } catch (error) {
    return NextResponse.json({ error: "Ошибка сервера" }, { status: 500 });
  }
}