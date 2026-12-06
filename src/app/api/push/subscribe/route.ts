import { NextResponse } from "next/server";
import { addSub, removeSub, type PushSub } from "@/lib/pushStore";

export const runtime = "nodejs";

// Register / unregister a browser for AQI alert pushes.
export async function POST(req: Request) {
  try {
    const sub = (await req.json()) as PushSub;
    if (!sub?.endpoint || !sub?.keys?.p256dh || !sub?.keys?.auth) {
      return NextResponse.json({ ok: false, error: "Malformed subscription." }, { status: 400 });
    }
    addSub({ endpoint: sub.endpoint, keys: { p256dh: sub.keys.p256dh, auth: sub.keys.auth } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false, error: "Malformed subscription." }, { status: 400 });
  }
}

export async function DELETE(req: Request) {
  try {
    const { endpoint } = (await req.json()) as { endpoint?: string };
    if (endpoint) removeSub(endpoint);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: true });
  }
}
