import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { generateJobCode } from "@/lib/job-code";
import { createNotification } from "@/lib/notifications";

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q")?.trim();
  const status = searchParams.get("status");
  const doctorId = searchParams.get("doctorId");
  const workTypeId = searchParams.get("workTypeId");
  const priority = searchParams.get("priority");

  const jobs = await prisma.job.findMany({
    where: {
      ...(status ? { status } : {}),
      ...(doctorId ? { doctorId } : {}),
      ...(workTypeId ? { workTypeId } : {}),
      ...(priority ? { priority } : {}),
      ...(q
        ? {
            OR: [
              { code: { contains: q, mode: "insensitive" } },
              { patientName: { contains: q, mode: "insensitive" } },
              { description: { contains: q, mode: "insensitive" } },
              { toothNumbers: { contains: q } },
              { doctor: { name: { contains: q, mode: "insensitive" } } },
            ],
          }
        : {}),
    },
    include: { doctor: true, workType: true },
    orderBy: [{ dueDate: "asc" }, { createdAt: "desc" }],
  });

  return NextResponse.json(jobs);
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const body = await req.json();
  const patientName = String(body.patientName ?? "").trim();
  const doctorId = String(body.doctorId ?? "").trim();
  const workTypeId = String(body.workTypeId ?? "").trim();

  if (!patientName || !doctorId || !workTypeId) {
    return NextResponse.json(
      { error: "Paciente, doctor y tipo de trabajo son obligatorios" },
      { status: 400 }
    );
  }

  const code = body.code?.trim() || (await generateJobCode());
  const workType = await prisma.workType.findUnique({ where: { id: workTypeId } });
  let dueDate: Date | null = body.dueDate ? new Date(body.dueDate) : null;
  if (!dueDate && workType?.estimatedDays) {
    dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + workType.estimatedDays);
  }

  const job = await prisma.job.create({
    data: {
      code,
      patientName,
      description: body.description?.trim() || null,
      status: body.status || "PENDIENTE",
      priority: body.priority || "NORMAL",
      dueDate,
      price:
        body.price != null && body.price !== ""
          ? Number(body.price)
          : (workType?.basePrice ?? null),
      toothNumbers: body.toothNumbers?.trim() || null,
      shade: body.shade?.trim() || null,
      notes: body.notes?.trim() || null,
      doctorId,
      workTypeId,
      deliveredAt: body.status === "ENTREGADO" ? new Date() : null,
    },
    include: { doctor: true, workType: true },
  });

  await createNotification({
    title: `Nuevo trabajo ${job.code}`,
    message: `${job.patientName} — ${job.workType.name} para ${job.doctor.name}`,
    type: job.priority === "URGENTE" ? "WARNING" : "INFO",
    link: `/trabajos?id=${job.id}`,
    userId: session.user.id,
  });

  return NextResponse.json(job, { status: 201 });
}
