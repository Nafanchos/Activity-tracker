New-Item -ItemType Directory -Force -Path "app/api/profile/password" | Out-Null; node -e 'require("fs").writeFileSync("app/api/profile/password/route.ts", `import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Не авторизован" }, { status: 401 });
  }

  try {
    const { currentPassword, newPassword } = await req.json();

    if (!currentPassword || !newPassword) {
      return NextResponse.json({ error: "Заполните оба поля" }, { status: 400 });
    }

    if (String(newPassword).trim().length < 6) {
      return NextResponse.json({ error: "Новый пароль должен быть не менее 6 символов" }, { status: 400 });
    }

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
    });

    if (!user) {
      return NextResponse.json({ error: "Пользователь не найден" }, { status: 404 });
    }

    const isValid = await bcrypt.compare(String(currentPassword), user.passwordHash);
    if (!isValid) {
      return NextResponse.json({ error: "Текущий пароль указан неверно" }, { status: 400 });
    }

    const passwordHash = await bcrypt.hash(String(newPassword).trim(), 10);
    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash },
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Ошибка сервера" }, { status: 500 });
  }
}
`, "utf8"); console.log("Password API created!");'
