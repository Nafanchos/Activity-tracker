import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { NextResponse } from "next/server";

export async function GET(req: Request) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Не авторизован" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const year = parseInt(searchParams.get("year") || "2026");

  try {
    const reports = await prisma.weekReport.findMany({
      where: { 
        userId: session.user.id, 
        year 
      },
      select: { weekNumber: true, status: true }
    });

    // Превращаем в объект вида { 41: "SUBMITTED", 42: "DRAFT" }
    const statusMap = reports.reduce((acc, r) => {
      acc[r.weekNumber] = r.status;
      return acc;
    }, {} as Record<number, string>);

    return NextResponse.json(statusMap);
  } catch (error) {
    return NextResponse.json({ error: "Ошибка" }, { status: 500 });
  }
}