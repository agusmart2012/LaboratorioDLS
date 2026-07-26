import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getVapidPublicKey } from "@/lib/web-push";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const publicKey = getVapidPublicKey();
  if (!publicKey) return NextResponse.json({ error: "Push no configurado" }, { status: 503 });
  return NextResponse.json({ publicKey });
}
