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
  const week = parseInt(searchParams.get("week") || "1");

  try {
    const [reports, employees] = await Promise.all([
      prisma.weekReport.findMany({
        where: {
          tenantId: session.user.tenantId,
          year,
          weekNumber: week,
          status: { not: "DRAFT" },
          tasks: { some: {} },
        },
        include: {
          user: { select: { id: true, name: true, email: true } },
          tasks: { orderBy: { createdAt: "asc" } },
        },
        orderBy: { user: { name: "asc" } },
      }),
      prisma.user.findMany({
        where: {
          tenantId: session.user.tenantId,
          role: { in: ["USER", "HEAD"] },
        },
        select: { id: true, name: true, email: true },
        orderBy: { name: "asc" },
      }),
    ]);

    const submittedUserIds = new Set(reports.map((r) => r.userId));
    const submissionStatus = employees
      .map((emp) => ({
        id: emp.id,
        name: emp.name || emp.email,
        submitted: submittedUserIds.has(emp.id),
      }))
      .sort((a, b) => Number(a.submitted) - Number(b.submitted));

    return NextResponse.json({ reports, submissionStatus });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Ошибка сервера" }, { status: 500 });
  }
}
