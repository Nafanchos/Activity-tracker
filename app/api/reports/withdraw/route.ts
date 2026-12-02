import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { NextResponse } from "next/server";
import { isAdminRole } from "@/lib/roles";

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Не авторизован" }, { status: 401 });

  try {
    const { reportId } = await req.json();
    const report = await prisma.weekReport.findUnique({ where: { id: reportId } });

    if (!report) {
      return NextResponse.json({ error: "Отчёт не найден" }, { status: 404 });
    }

    const isOwner = report.userId === session.user.id;
    const isAdmin = isAdminRole(session.user.role);;
    if (!isOwner && !isAdmin) {
      return NextResponse.json({ error: "Доступ запрещён" }, { status: 403 });
    }

    if (report.status === "DRAFT") {
      return NextResponse.json({ error: "Отчёт уже в черновике" }, { status: 400 });
    }

    await prisma.weekReport.update({
      where: { id: reportId },
      data: { status: "DRAFT", submittedAt: null },
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Ошибка сервера" }, { status: 500 });
  }
}