import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { createNotification } from "@/lib/notifications";

const registerSchema = z.object({
  name: z.string().trim().min(2, "El nombre debe tener al menos 2 caracteres").max(100),
  email: z
    .string()
    .trim()
    .email("Email inválido")
    .max(200)
    .transform((v) => v.toLowerCase()),
  password: z.string().min(6, "La contraseña debe tener al menos 6 caracteres").max(100),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Datos inválidos" },
        { status: 400 }
      );
    }

    const { name, email, password } = parsed.data;
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json({ error: "Ya existe una cuenta con ese email" }, { status: 409 });
    }

    const userCount = await prisma.user.count();
    const passwordHash = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: {
        name,
        email,
        passwordHash,
        role: userCount === 0 ? "admin" : "user",
      },
      select: { id: true, name: true, email: true, role: true },
    });

    await createNotification({
      title: "Cuenta creada",
      message: `Bienvenido/a ${user.name}. Empezá agregando tipos de trabajo y doctores.`,
      type: "SUCCESS",
      link: "/",
      userId: user.id,
      push: false,
    });

    return NextResponse.json({ ok: true, user }, { status: 201 });
  } catch (err) {
    console.error("Register error:", err);
    return NextResponse.json({ error: "No se pudo crear la cuenta" }, { status: 500 });
  }
}
