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

  const workTypes = await prisma.workType.findMany({
    where: {
      ...(activeOnly ? { active: true } : {}),
      ...(q
        ? {
            OR: [
              { name: { contains: q, mode: "insensitive" } },
              { description: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    include: { _count: { select: { jobs: true } } },
    orderBy: { name: "asc" },
  });

  return NextResponse.json(workTypes);
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const body = await req.json();
  const name = String(body.name ?? "").trim();
  if (!name) return NextResponse.json({ error: "El nombre es obligatorio" }, { status: 400 });

  const existing = await prisma.workType.findUnique({ where: { name } });
  if (existing) {
    return NextResponse.json({ error: "Ya existe un tipo con ese nombre" }, { status: 400 });
  }

  const workType = await prisma.workType.create({
    data: {
      name,
      description: body.description?.trim() || null,
      basePrice: body.basePrice != null && body.basePrice !== "" ? Number(body.basePrice) : null,
      estimatedDays:
        body.estimatedDays != null && body.estimatedDays !== ""
          ? Number(body.estimatedDays)
          : null,
      active: body.active !== false,
    },
  });

  await createNotification({
    title: "Tipo de trabajo agregado",
    message: `Se agregó "${workType.name}".`,
    type: "SUCCESS",
    link: "/tipos",
    userId: session.user.id,
  });

  return NextResponse.json(workType, { status: 201 });
}
