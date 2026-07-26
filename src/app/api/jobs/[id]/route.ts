import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createNotification } from "@/lib/notifications";

type Params = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: Params) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const { id } = await params;
  const job = await prisma.job.findUnique({
    where: { id },
    include: { doctor: true, workType: true },
  });
  if (!job) return NextResponse.json({ error: "No encontrado" }, { status: 404 });
  return NextResponse.json(job);
}

export async function PUT(req: NextRequest, { params }: Params) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const { id } = await params;
  const body = await req.json();
  const existing = await prisma.job.findUnique({
    where: { id },
    include: { doctor: true, workType: true },
  });
  if (!existing) return NextResponse.json({ error: "No encontrado" }, { status: 404 });

  const patientName = String(body.patientName ?? existing.patientName).trim();
  const doctorId = String(body.doctorId ?? existing.doctorId).trim();
  const workTypeId = String(body.workTypeId ?? existing.workTypeId).trim();
  const status = body.status ?? existing.status;

  const job = await prisma.job.update({
    where: { id },
    data: {
      patientName,
      description:
        body.description !== undefined ? body.description?.trim() || null : existing.description,
      status,
      priority: body.priority ?? existing.priority,
      dueDate:
        body.dueDate !== undefined
          ? body.dueDate
            ? new Date(body.dueDate)
            : null
          : existing.dueDate,
      price:
        body.price !== undefined
          ? body.price != null && body.price !== ""
            ? Number(body.price)
            : null
          : existing.price,
      toothNumbers:
        body.toothNumbers !== undefined
          ? body.toothNumbers?.trim() || null
          : existing.toothNumbers,
      shade: body.shade !== undefined ? body.shade?.trim() || null : existing.shade,
      notes: body.notes !== undefined ? body.notes?.trim() || null : existing.notes,
      doctorId,
      workTypeId,
      deliveredAt:
        status === "ENTREGADO"
          ? (existing.deliveredAt ?? new Date())
          : status !== "ENTREGADO"
            ? null
            : existing.deliveredAt,
    },
    include: { doctor: true, workType: true },
  });

  if (existing.status !== job.status) {
    await createNotification({
      title: `Estado actualizado: ${job.code}`,
      message: `${job.patientName} pasó de ${existing.status} a ${job.status}`,
      type: job.status === "ENTREGADO" ? "SUCCESS" : "INFO",
      link: `/trabajos?id=${job.id}`,
      userId: session.user.id,
    });
  }

  return NextResponse.json(job);
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const { id } = await params;
  try {
    await prisma.job.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "No encontrado" }, { status: 404 });
  }
}
