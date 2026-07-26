import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

type Params = { params: Promise<{ id: string }> };

export async function PUT(req: NextRequest, { params }: Params) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const { id } = await params;
  const body = await req.json();
  const name = String(body.name ?? "").trim();
  if (!name) return NextResponse.json({ error: "El nombre es obligatorio" }, { status: 400 });

  const duplicate = await prisma.workType.findFirst({ where: { name, NOT: { id } } });
  if (duplicate) {
    return NextResponse.json({ error: "Ya existe un tipo con ese nombre" }, { status: 400 });
  }

  try {
    const workType = await prisma.workType.update({
      where: { id },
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
    return NextResponse.json(workType);
  } catch {
    return NextResponse.json({ error: "No encontrado" }, { status: 404 });
  }
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const { id } = await params;
  const jobsCount = await prisma.job.count({ where: { workTypeId: id } });

  if (jobsCount > 0) {
    const workType = await prisma.workType.update({ where: { id }, data: { active: false } });
    return NextResponse.json({
      ...workType,
      message: "Tiene trabajos asociados. Se desactivó.",
    });
  }

  try {
    await prisma.workType.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "No encontrado" }, { status: 404 });
  }
}
