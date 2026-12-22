import { presenceStore, safeCountry } from "@/lib/presence/store";

/**
 * The presence heartbeat. A tab POSTs its random token every 25 s; the record
 * upserted here holds only `{ country, seenAt }` under that token, and the
 * response is the live count plus the countries present this minute.
 *
 * The country comes from Vercel's edge geo header — country level, never
 * finer — and from nowhere else. Off Vercel (`next start` on a machine) the
 * geo path is proven through an explicit mock header instead, so the same
 * code path is exercised without pretending a local request has a location.
 * No IP address exists on any path through this file: the two header names
 * below are the only request fields consulted.
 */

const TOKEN = /^[0-9a-f-]{16,64}$/i;
const GEO_HEADER_ON_VERCEL = "x-vercel-ip-country";
/** Mock header for local proof only; Vercel ignores it by construction. */
const GEO_HEADER_OFF_VERCEL = "x-mock-country";

function noStore(status: number): Response {
  return new Response(null, { status, headers: { "cache-control": "no-store" } });
}

/** Not configured is not an error: the deployment simply has no counter yet. */
function unconfigured(): Response {
  return noStore(204);
}

export async function POST(request: Request) {
  const store = presenceStore();
  if (!store) return unconfigured();

  let token: unknown;
  try {
    const body = (await request.json()) as { token?: unknown };
    token = body?.token;
  } catch {
    return noStore(400);
  }
  if (typeof token !== "string" || !TOKEN.test(token)) return noStore(400);

  const country = safeCountry(
    request.headers.get(process.env.VERCEL ? GEO_HEADER_ON_VERCEL : GEO_HEADER_OFF_VERCEL),
  );

  try {
    const snapshot = await store.beat(token, country, Date.now());
    return Response.json(snapshot, { headers: { "cache-control": "no-store" } });
  } catch {
    return noStore(503);
  }
}
