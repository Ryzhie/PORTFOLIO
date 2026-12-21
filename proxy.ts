import { NextRequest, NextResponse } from "next/server";

const COOKIE = "ryzhe_gate";

async function valid(value: string | undefined) {
  if (!value) return false;
  const [body, signature] = value.split(".");
  const secret = process.env.COOKIE_SECRET;
  if (!body || !signature || !secret || Number(body) < Date.now()) return false;
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
  const bytes = new Uint8Array(signature.match(/.{1,2}/g)?.map((byte) => parseInt(byte, 16)) ?? []);
  return crypto.subtle.verify("HMAC", key, bytes, new TextEncoder().encode(body));
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname === "/gate" || pathname.startsWith("/api/gate") || pathname.startsWith("/_next/") || pathname === "/favicon.ico") return NextResponse.next();
  if (process.env.SITE_GATE !== "on" || await valid(request.cookies.get(COOKIE)?.value)) return NextResponse.next();
  return NextResponse.redirect(new URL("/gate", request.url));
}

export const config = { matcher: ["/:path*"], runtime: "nodejs" };
