import { createHmac, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";

const COOKIE = "ryzhe_gate";
const WINDOW_MS = 10 * 60 * 1000;
const attempts = new Map<string, { count: number; reset: number }>();

function token(expires: number) {
  const secret = process.env.COOKIE_SECRET;
  if (!secret) throw new Error("COOKIE_SECRET is not configured");
  const body = `${expires}`;
  return `${body}.${createHmac("sha256", secret).update(body).digest("hex")}`;
}

export async function POST(request: NextRequest) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const now = Date.now();
  const current = attempts.get(ip);
  if (!current || current.reset <= now) attempts.set(ip, { count: 0, reset: now + WINDOW_MS });
  const record = attempts.get(ip)!;
  if (record.count >= 5) return NextResponse.json({ error: "Too many attempts" }, { status: 429 });
  record.count += 1;

  const body = await request.json().catch(() => ({}));
  const submitted = typeof body.code === "string" ? body.code : "";
  const expected = process.env.SITE_CODE;
  if (!expected || submitted.length !== expected.length || !timingSafeEqual(Buffer.from(submitted), Buffer.from(expected))) return NextResponse.json({ error: "Invalid code" }, { status: 401 });

  const response = NextResponse.json({ ok: true });
  response.cookies.set(COOKIE, token(now + 7 * 24 * 60 * 60 * 1000), { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 7 * 24 * 60 * 60 });
  return response;
}
