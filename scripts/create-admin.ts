import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaClient } from "../app/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

async function main() {
  const email = "admin@activity.ru";
  const password = "admin123";

  const existingUser = await prisma.user.findUnique({ where: { email } });
  if (existingUser) {
    console.log("Пользователь уже существует:", email);
    process.exit(0);
  }

  // Создаём компанию (Tenant)
  const tenant = await prisma.tenant.create({
    data: {
      name: "Моя компания",
      slug: "my-company",
    },
  });

  // Хешируем пароль
  const passwordHash = await bcrypt.hash(password, 10);

  // Создаём админа
  const user = await prisma.user.create({
    data: {
      email,
      passwordHash,
      name: "Администратор",
      role: "ADMIN",
      tenantId: tenant.id,
    },
  });

  console.log("✅ Админ создан!");
  console.log("Email:", user.email);
  console.log("Пароль:", password);
  console.log("Tenant ID:", tenant.id);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });