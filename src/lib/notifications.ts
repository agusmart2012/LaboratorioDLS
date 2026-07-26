import { prisma } from "./prisma";
import { sendPushToAll, sendPushToUser } from "./web-push";

export async function createNotification(params: {
  title: string;
  message: string;
  type?: string;
  link?: string;
  userId?: string;
  push?: boolean;
}) {
  const notification = await prisma.notification.create({
    data: {
      title: params.title,
      message: params.message,
      type: params.type ?? "INFO",
      link: params.link,
      userId: params.userId,
    },
  });

  if (params.push !== false) {
    try {
      const payload = {
        title: params.title,
        body: params.message,
        url: params.link || "/notificaciones",
        tag: notification.id,
        type: params.type,
      };
      if (params.userId) await sendPushToUser(params.userId, payload);
      else await sendPushToAll(payload);
    } catch (err) {
      console.error("Push error:", err);
    }
  }

  return notification;
}

export async function checkDueJobsAndNotify(userId?: string) {
  const now = new Date();
  const inTwoDays = new Date();
  inTwoDays.setDate(inTwoDays.getDate() + 2);

  const overdue = await prisma.job.findMany({
    where: {
      dueDate: { lt: now },
      status: { notIn: ["ENTREGADO", "CANCELADO"] },
    },
    include: { doctor: true, workType: true },
  });

  const upcoming = await prisma.job.findMany({
    where: {
      dueDate: { gte: now, lte: inTwoDays },
      status: { notIn: ["ENTREGADO", "CANCELADO"] },
    },
    include: { doctor: true, workType: true },
  });

  const recent = await prisma.notification.findMany({
    where: {
      createdAt: { gte: new Date(Date.now() - 12 * 60 * 60 * 1000) },
      type: { in: ["WARNING", "DANGER"] },
    },
    select: { title: true, message: true },
  });
  const seen = new Set(recent.map((n) => `${n.title}|${n.message}`));

  for (const job of overdue) {
    const title = `Trabajo vencido: ${job.code}`;
    const message = `${job.patientName} (${job.workType.name}) para ${job.doctor.name} venció.`;
    if (!seen.has(`${title}|${message}`)) {
      await createNotification({
        title,
        message,
        type: "DANGER",
        link: `/trabajos?id=${job.id}`,
        userId,
      });
    }
  }

  for (const job of upcoming) {
    const title = `Entrega próxima: ${job.code}`;
    const message = `${job.patientName} (${job.workType.name}) vence pronto.`;
    if (!seen.has(`${title}|${message}`)) {
      await createNotification({
        title,
        message,
        type: "WARNING",
        link: `/trabajos?id=${job.id}`,
        userId,
      });
    }
  }

  return { overdue: overdue.length, upcoming: upcoming.length };
}
