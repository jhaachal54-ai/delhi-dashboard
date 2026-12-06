import { NextResponse } from "next/server";

export const runtime = "nodejs";

// Newsletter signups via Buttondown's free tier. Needs BUTTONDOWN_API_KEY in
// .env.local (Settings → API on buttondown.com); without it the endpoint
// reports "not configured" and the client shows a friendly message.
export async function POST(req: Request) {
  let email = "";
  try {
    const body = await req.json();
    email = String(body?.email ?? "").trim();
  } catch {
    /* fall through to validation */
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ ok: false, error: "Enter a valid email address." }, { status: 400 });
  }

  const key = process.env.BUTTONDOWN_API_KEY;
  if (!key) {
    return NextResponse.json(
      { ok: false, error: "Newsletter isn't configured yet." },
      { status: 501 }
    );
  }

  try {
    const res = await fetch("https://api.buttondown.com/v1/subscribers", {
      method: "POST",
      headers: {
        Authorization: `Token ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ email_address: email, tags: ["netra"] }),
      signal: AbortSignal.timeout(9000),
    });
    if (res.status === 201) return NextResponse.json({ ok: true });
    const detail = await res.text();
    // Buttondown returns 400 with a code for already-subscribed addresses.
    if (res.status === 400 && /already/i.test(detail)) {
      return NextResponse.json({ ok: true, note: "You're already on the list." });
    }
    return NextResponse.json(
      { ok: false, error: "Signup failed — try again in a bit." },
      { status: 502 }
    );
  } catch {
    return NextResponse.json(
      { ok: false, error: "Signup failed — try again in a bit." },
      { status: 502 }
    );
  }
}
