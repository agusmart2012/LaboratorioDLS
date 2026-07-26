import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import * as XLSX from "xlsx";
import { formatDate } from "@/lib/constants";

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const type = searchParams.get("type") || "trabajos";
  const status = searchParams.get("status");
  const doctorId = searchParams.get("doctorId");

  if (type === "doctores") {
    const doctors = await prisma.doctor.findMany({
      include: { _count: { select: { jobs: true } } },
      orderBy: { name: "asc" },
    });
    const rows = doctors.map((d) => ({
      Nombre: d.name,
      Email: d.email ?? "",
      Telefono: d.phone ?? "",
      Clinica: d.clinic ?? "",
      Notas: d.notes ?? "",
      Activo: d.active ? "Sí" : "No",
      "Cant. trabajos": d._count.jobs,
      "Fecha alta": formatDate(d.createdAt),
    }));
    return excelResponse(rows, "doctores", "Doctores");
  }

  if (type === "tipos") {
    const workTypes = await prisma.workType.findMany({
      include: { _count: { select: { jobs: true } } },
      orderBy: { name: "asc" },
    });
    const rows = workTypes.map((wt) => ({
      Nombre: wt.name,
      Descripcion: wt.description ?? "",
      "Precio base": wt.basePrice ?? "",
      "Días estimados": wt.estimatedDays ?? "",
      Activo: wt.active ? "Sí" : "No",
      "Cant. trabajos": wt._count.jobs,
    }));
    return excelResponse(rows, "tipos-trabajo", "Tipos de trabajo");
  }

  const jobs = await prisma.job.findMany({
    where: {
      ...(status ? { status } : {}),
      ...(doctorId ? { doctorId } : {}),
    },
    include: { doctor: true, workType: true },
    orderBy: { createdAt: "desc" },
  });

  const rows = jobs.map((j) => ({
    Codigo: j.code,
    Paciente: j.patientName,
    Doctor: j.doctor.name,
    Clinica: j.doctor.clinic ?? "",
    "Tipo de trabajo": j.workType.name,
    Estado: j.status,
    Prioridad: j.priority,
    "Fecha ingreso": formatDate(j.receivedAt),
    "Fecha entrega": formatDate(j.dueDate),
    "Fecha entregado": formatDate(j.deliveredAt),
    Precio: j.price ?? "",
    Piezas: j.toothNumbers ?? "",
    Color: j.shade ?? "",
    Descripcion: j.description ?? "",
    Notas: j.notes ?? "",
  }));

  return excelResponse(rows, "trabajos", "Trabajos");
}

function excelResponse(
  rows: Record<string, string | number>[],
  filename: string,
  sheetName: string
) {
  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);

  const keys = rows.length > 0 ? Object.keys(rows[0]) : [];
  worksheet["!cols"] = keys.map((key) => {
    const maxLen = Math.max(key.length, ...rows.map((r) => String(r[key] ?? "").length));
    return { wch: Math.min(Math.max(maxLen + 2, 10), 40) };
  });

  const buffer = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });
  const date = new Date().toISOString().slice(0, 10);

  return new NextResponse(buffer, {
    status: 200,
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${filename}-${date}.xlsx"`,
    },
  });
}
