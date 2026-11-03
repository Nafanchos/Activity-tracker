import "dotenv/config";
import { PrismaClient } from "../app/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

async function main() {
  const tenant = await prisma.tenant.findFirst();
  if (!tenant) {
    console.log("Сначала создайте админа (scripts/create-admin.ts)");
    return;
  }

  const docTypes = [
    { name: "ТЗ", color: "blue", sortOrder: 1 },
    { name: "ПД", color: "green", sortOrder: 2 },
    { name: "РД", color: "purple", sortOrder: 3 },
    { name: "ПНР", color: "orange", sortOrder: 4 },
    { name: "Акт", color: "gray", sortOrder: 5 },
  ];

  for (const dt of docTypes) {
    await prisma.docType.upsert({
      where: { tenantId_name: { tenantId: tenant.id, name: dt.name } },
      update: {},
      create: {
        tenantId: tenant.id,
        name: dt.name,
        color: dt.color,
        sortOrder: dt.sortOrder,
      },
    });
  }

  console.log("✅ Справочник типов документов заполнен!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });