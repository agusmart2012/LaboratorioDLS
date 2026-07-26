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

  try {
    const doctor = await prisma.doctor.update({
      where: { id },
      data: {
        name,
        email: body.email?.trim() || null,
        phone: body.phone?.trim() || null,
        clinic: body.clinic?.trim() || null,
        notes: body.notes?.trim() || null,
        active: body.active !== false,
      },
    });
    return NextResponse.json(doctor);
  } catch {
    return NextResponse.json({ error: "No encontrado" }, { status: 404 });
  }
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const { id } = await params;
  const jobsCount = await prisma.job.count({ where: { doctorId: id } });

  if (jobsCount > 0) {
    const doctor = await prisma.doctor.update({ where: { id }, data: { active: false } });
    return NextResponse.json({
      ...doctor,
      message: "Tiene trabajos asociados. Se desactivó.",
    });
  }

  try {
    await prisma.doctor.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "No encontrado" }, { status: 404 });
  }
}
