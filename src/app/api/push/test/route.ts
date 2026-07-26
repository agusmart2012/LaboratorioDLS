import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { createNotification } from "@/lib/notifications";

export async function POST() {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  await createNotification({
    title: "Prueba de LabAdmin",
    message: "Si ves esto, las notificaciones push están bien en este dispositivo.",
    type: "SUCCESS",
    link: "/notificaciones",
    userId: session.user.id,
  });

  return NextResponse.json({ ok: true });
}
