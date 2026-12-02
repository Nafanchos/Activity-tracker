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
    const reports = await prisma.weekReport.findMany({
      where: { tenantId: session.user.tenantId, year, weekNumber: week },
      include: {
        user: { select: { name: true, email: true } },
        tasks: true,
      },
    });

    return NextResponse.json({ reports });
  } catch (error) {
    return NextResponse.json({ error: "Ошибка сервера" }, { status: 500 });
  }
}