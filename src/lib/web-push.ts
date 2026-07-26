import webpush from "web-push";
import { prisma } from "./prisma";

let configured = false;

function ensureWebPush() {
  if (configured) return true;
  const publicKey = process.env.VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT || "mailto:admin@labadmin.com";
  if (!publicKey || !privateKey) return false;
  webpush.setVapidDetails(subject, publicKey, privateKey);
  configured = true;
  return true;
}

export function getVapidPublicKey() {
  return process.env.VAPID_PUBLIC_KEY || null;
}

export async function sendPushToUser(
  userId: string | undefined | null,
  payload: { title: string; body: string; url?: string; tag?: string; type?: string }
) {
  if (!ensureWebPush()) return { sent: 0 };

  const subscriptions = userId
    ? await prisma.pushSubscription.findMany({ where: { userId } })
    : await prisma.pushSubscription.findMany();

  if (subscriptions.length === 0) return { sent: 0 };

  const body = JSON.stringify({
    title: payload.title,
    body: payload.body,
    url: payload.url || "/notificaciones",
    tag: payload.tag || "labadmin",
    type: payload.type || "INFO",
  });

  let sent = 0;
  await Promise.all(
    subscriptions.map(async (sub) => {
      try {
        await webpush.sendNotification(
          { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
          body,
          { TTL: 60 * 60 * 12, urgency: payload.type === "DANGER" ? "high" : "normal" }
        );
        sent += 1;
      } catch (err: unknown) {
        const statusCode =
          typeof err === "object" && err && "statusCode" in err
            ? Number((err as { statusCode: number }).statusCode)
            : 0;
        if (statusCode === 404 || statusCode === 410) {
          await prisma.pushSubscription.delete({ where: { id: sub.id } }).catch(() => null);
        }
      }
    })
  );

  return { sent };
}

export async function sendPushToAll(payload: {
  title: string;
  body: string;
  url?: string;
  tag?: string;
  type?: string;
}) {
  return sendPushToUser(null, payload);
}
