import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const count = await prisma.user.count();
  if (count > 0) {
    console.log("Ya hay usuarios. Seed omitido.");
    return;
  }

  const passwordHash = await bcrypt.hash("admin123", 10);
  const admin = await prisma.user.create({
    data: {
      email: "admin@labadmin.com",
      name: "Administrador",
      passwordHash,
      role: "admin",
    },
  });

  await prisma.notification.create({
    data: {
      title: "Bienvenido a LabAdmin",
      message: "Creá tipos de trabajo y doctores, luego cargá trabajos. También podés usar /register.",
      type: "INFO",
      userId: admin.id,
    },
  });

  console.log("OK. Demo: admin@labadmin.com / admin123");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
