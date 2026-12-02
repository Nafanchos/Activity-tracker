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
    const totalUsers = await prisma.user.count({
      where: { tenantId: session.user.tenantId }
    });

    // Ищем отчеты, в которых ЕСТЬ задачи (tasks: { some: {} })
    const reports = await prisma.weekReport.findMany({
      where: {
        tenantId: session.user.tenantId,
        year,
        tasks: { some: {} } // <--- Вот эта магия отсекает пустые отчеты
      },
      select: { weekNumber: true, userId: true },
    });

    const weekData: Record<number, Set<string>> = {};
    reports.forEach((r) => {
      if (!weekData[r.weekNumber]) weekData[r.weekNumber] = new Set();
      weekData[r.weekNumber].add(r.userId);
    });

    const weeksStatus: Record<number, "partial" | "full"> = {};
    Object.entries(weekData).forEach(([weekStr, users]) => {
      const week = parseInt(weekStr);
      const count = users.size;
      
      if (count >= totalUsers && totalUsers > 0) {
        weeksStatus[week] = "full";
      } else {
        weeksStatus[week] = "partial";
      }
    });

    return NextResponse.json(weeksStatus);
  } catch (error) {
    return NextResponse.json({ error: "Ошибка сервера" }, { status: 500 });
  }
}