import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createNotification } from "@/lib/notifications";

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q")?.trim();
  const activeOnly = searchParams.get("active") !== "false";

  const doctors = await prisma.doctor.findMany({
    where: {
      ...(activeOnly ? { active: true } : {}),
      ...(q
        ? {
            OR: [
              { name: { contains: q, mode: "insensitive" } },
              { email: { contains: q, mode: "insensitive" } },
              { clinic: { contains: q, mode: "insensitive" } },
              { phone: { contains: q } },
            ],
          }
        : {}),
    },
    include: { _count: { select: { jobs: true } } },
    orderBy: { name: "asc" },
  });

  return NextResponse.json(doctors);
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const body = await req.json();
  const name = String(body.name ?? "").trim();
  if (!name) return NextResponse.json({ error: "El nombre es obligatorio" }, { status: 400 });

  const doctor = await prisma.doctor.create({
    data: {
      name,
      email: body.email?.trim() || null,
      phone: body.phone?.trim() || null,
      clinic: body.clinic?.trim() || null,
      notes: body.notes?.trim() || null,
      active: body.active !== false,
    },
  });

  await createNotification({
    title: "Doctor agregado",
    message: `Se agregó a ${doctor.name}.`,
    type: "SUCCESS",
    link: "/doctores",
    userId: session.user.id,
  });

  return NextResponse.json(doctor, { status: 201 });
}
