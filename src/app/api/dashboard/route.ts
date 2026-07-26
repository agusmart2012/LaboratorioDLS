import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const now = new Date();
  const inTwoDays = new Date();
  inTwoDays.setDate(inTwoDays.getDate() + 2);

  const [
    totalJobs,
    pending,
    inProgress,
    ready,
    delivered,
    overdue,
    dueSoon,
    doctorsCount,
    workTypesCount,
    recentJobs,
    unreadNotifications,
  ] = await Promise.all([
    prisma.job.count(),
    prisma.job.count({ where: { status: "PENDIENTE" } }),
    prisma.job.count({ where: { status: "EN_PROCESO" } }),
    prisma.job.count({ where: { status: "LISTO" } }),
    prisma.job.count({ where: { status: "ENTREGADO" } }),
    prisma.job.count({
      where: {
        dueDate: { lt: now },
        status: { notIn: ["ENTREGADO", "CANCELADO"] },
      },
    }),
    prisma.job.count({
      where: {
        dueDate: { gte: now, lte: inTwoDays },
        status: { notIn: ["ENTREGADO", "CANCELADO"] },
      },
    }),
    prisma.doctor.count({ where: { active: true } }),
    prisma.workType.count({ where: { active: true } }),
    prisma.job.findMany({
      take: 8,
      orderBy: { createdAt: "desc" },
      include: { doctor: true, workType: true },
    }),
    prisma.notification.count({
      where: {
        OR: [{ userId: session.user.id }, { userId: null }],
        read: false,
      },
    }),
  ]);

  return NextResponse.json({
    stats: {
      totalJobs,
      pending,
      inProgress,
      ready,
      delivered,
      overdue,
      dueSoon,
      doctorsCount,
      workTypesCount,
      unreadNotifications,
    },
    recentJobs,
  });
}
