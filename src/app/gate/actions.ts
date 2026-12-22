'use server';

import { timingSafeEqual } from 'node:crypto';
import { cookies, headers } from 'next/headers';

/**
 * The gate's verification end. There is one code, it lives on the server, and
 * the client never learns it — the browser sends digits and gets a yes or a no.
 *
 * The code can be overridden with RYZHE_GATE_CODE; the fallback is the one Rishi
 * set. Unlike the old version-2 gate it does not fail open when the variable is
 * missing: an unset secret falls back to the known code rather than opening the
 * door. A short constant-time compare keeps the failure timing uninformative,
 * and a per-instance attempt window keeps a script from walking all 10^6 codes.
 */

const GATE_CODE = process.env.RYZHE_GATE_CODE ?? '131209';
const COOKIE = 'ryzhe_gate';
const COOKIE_DAYS = 30;
const WINDOW_MS = 60_000;
const LIMIT = 8;
const MAX_TRACKED = 512;

const attempts = new Map<string, { count: number; since: number }>();

const sameCode = (attempt: string) => {
  const left = Buffer.from(attempt.padEnd(8, '\0'), 'utf8');
  const right = Buffer.from(GATE_CODE.padEnd(8, '\0'), 'utf8');
  return left.length === right.length && timingSafeEqual(left, right);
};

const tooMany = async (key: string) => {
  const now = Date.now();
  const record = attempts.get(key);
  if (!record || now - record.since > WINDOW_MS) {
    if (attempts.size > MAX_TRACKED) attempts.clear();
    attempts.set(key, { count: 1, since: now });
    return false;
  }
  record.count += 1;
  return record.count > LIMIT;
};

export async function verifyGate(attempt: string): Promise<{ ok: boolean; message: string }> {
  const digits = String(attempt).replace(/\D/g, '').slice(0, 6);
  const forwarded = (await headers()).get('x-forwarded-for') ?? '';
  const key = forwarded.split(',')[0]?.trim() || 'unknown';

  if (await tooMany(key)) {
    return { ok: false, message: 'Too many tries. Wait a minute.' };
  }

  if (digits.length !== 6 || !sameCode(digits)) {
    await new Promise((resolve) => setTimeout(resolve, 240));
    return { ok: false, message: 'That is not the code.' };
  }

  (await cookies()).set(COOKIE, 'open', {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * COOKIE_DAYS,
  });

  return { ok: true, message: 'Unlocked.' };
}
