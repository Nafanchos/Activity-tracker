import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { isAdminRole } from "@/lib/roles";

const ALLOWED_ROLES = ["USER", "HEAD", "ADMIN"] as const;
type AllowedRole = (typeof ALLOWED_ROLES)[number];

function isValidRole(role: unknown): role is AllowedRole {
  return typeof role === "string" && ALLOWED_ROLES.includes(role as AllowedRole);
}

// Получить список сотрудников
export async function GET() {
  const session = await auth();
  if (!session?.user || !isAdminRole(session.user.role)) {
    return NextResponse.json({ error: "Доступ запрещён" }, { status: 403 });
  }

  try {
    const users = await prisma.user.findMany({
      where: { tenantId: session.user.tenantId },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        createdAt: true,
        _count: { select: { reports: true } },
      },
      orderBy: { createdAt: "asc" },
    });

    const rolePriority: Record<string, number> = {
      ADMIN: 1,
      HEAD: 2,
      USER: 3,
    };

    users.sort((a, b) => {
      const pA = rolePriority[a.role] ?? 99;
      const pB = rolePriority[b.role] ?? 99;
      return pA - pB;
    });

    return NextResponse.json(users);
  } catch (error) {
    return NextResponse.json({ error: "Ошибка сервера" }, { status: 500 });
  }
}


// Создать нового сотрудника
export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user || !isAdminRole(session.user.role)) {
    return NextResponse.json({ error: "Доступ запрещён" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const { email, name, password, role } = body;

    if (!email || !password) {
      return NextResponse.json({ error: "Логин и пароль обязательны" }, { status: 400 });
    }

    if (password.length < 6) {
      return NextResponse.json({ error: "Пароль должен быть не менее 6 символов" }, { status: 400 });
    }

    const existingUser = await prisma.user.findUnique({ where: { email: email.trim() } });
    if (existingUser) {
      return NextResponse.json({ error: "Пользователь с таким логином уже существует" }, { status: 400 });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const targetRole: AllowedRole = isValidRole(role) ? role : "USER";

    const newUser = await prisma.user.create({
      data: {
        email: email.trim(),
        name: name?.trim() || null,
        passwordHash,
        role: targetRole,
        tenantId: session.user.tenantId,
      },
      select: { id: true, email: true, name: true, role: true },
    });

    return NextResponse.json(newUser, { status: 201 });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Ошибка создания" }, { status: 500 });
  }
}

// Редактировать сотрудника (Логин, Роль, Пароль)
export async function PATCH(req: Request) {
  const session = await auth();
  if (!session?.user || !isAdminRole(session.user.role)) {
    return NextResponse.json({ error: "Доступ запрещён" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const { id, email, role, password } = body;

    if (!id) {
      return NextResponse.json({ error: "Не указан ID сотрудника" }, { status: 400 });
    }

    const targetUser = await prisma.user.findFirst({
      where: { id, tenantId: session.user.tenantId },
    });

    if (!targetUser) {
      return NextResponse.json({ error: "Сотрудник не найден" }, { status: 404 });
    }

    const updateData: any = {};

    if (email !== undefined) {
      const trimmedEmail = String(email).trim();
      if (!trimmedEmail) {
        return NextResponse.json({ error: "Логин не может быть пустым" }, { status: 400 });
      }
      if (trimmedEmail !== targetUser.email) {
        const duplicate = await prisma.user.findUnique({ where: { email: trimmedEmail } });
        if (duplicate) {
          return NextResponse.json({ error: "Этот Логин уже занят другим пользователем" }, { status: 400 });
        }
        updateData.email = trimmedEmail;
      }
    }

    if (role !== undefined) {
      if (!isValidRole(role)) {
        return NextResponse.json({ error: "Некорректная роль" }, { status: 400 });
      }
      updateData.role = role;
    }

    if (password && String(password).trim() !== "") {
      const trimmedPass = String(password).trim();
      if (trimmedPass.length < 6) {
        return NextResponse.json({ error: "Новый пароль должен быть не менее 6 символов" }, { status: 400 });
      }
      updateData.passwordHash = await bcrypt.hash(trimmedPass, 10);
    }

    const updated = await prisma.user.update({
      where: { id },
      data: updateData,
      select: { id: true, email: true, name: true, role: true },
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Ошибка обновления данных" }, { status: 500 });
  }
}

// Удалить сотрудника
export async function DELETE(req: Request) {
  const session = await auth();
  if (!session?.user || !isAdminRole(session.user.role)) {
    return NextResponse.json({ error: "Доступ запрещён" }, { status: 403 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "Не указан ID сотрудника" }, { status: 400 });
    }

    if (id === session.user.id) {
      return NextResponse.json({ error: "Нельзя удалить свою собственную учётную запись" }, { status: 400 });
    }

    const targetUser = await prisma.user.findFirst({
      where: { id, tenantId: session.user.tenantId },
    });

    if (!targetUser) {
      return NextResponse.json({ error: "Сотрудник не найден" }, { status: 404 });
    }

    await prisma.user.delete({ where: { id } });

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Ошибка при удалении" }, { status: 500 });
  }
}
