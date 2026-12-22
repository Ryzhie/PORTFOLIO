/**
 * The presence store holds one record per open tab: the tab's random token as
 * the key and `{ country, seenAt }` as the whole value. Nothing else is ever
 * written — no IP address, no city, no region, no user agent, no identifier
 * that outlives the tab. A record expires sixty seconds after its last
 * heartbeat, so a tab that closes is counted for one TTL at most.
 *
 * Two stores, chosen once per process:
 *
 *  - Upstash REST, when `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`
 *    are set. This is the production store on Vercel: one sorted set for the
 *    tokens (score = last seen) and one hash for the countries, pruned by TTL
 *    on every beat. Provisioning it is an account decision, not a code one.
 *  - One process' memory otherwise. `next start` serves every request from a
 *    single Node process, so the local count is correct. On Vercel without a
 *    store there is no store at all: several lambda instances each holding a
 *    private Map would disagree, so the endpoint refuses and the site simply
 *    shows nothing.
 */

export const PRESENCE_TTL_MS = 60_000;
/** The most records held at once, so a flood of fake tokens cannot grow the store unbounded. */
export const MAX_LIVE_TOKENS = 500;
/** How many distinct countries one response carries at most. */
export const MAX_COUNTRIES = 12;

export type PresenceSnapshot = {
  count: number;
  countries: string[];
};

export interface PresenceStore {
  beat(token: string, country: string | null, now: number): Promise<PresenceSnapshot>;
}

const COUNTRY = /^[A-Z]{2}$/;

/** The one gate every country passes through, wherever it came from. */
export function safeCountry(raw: string | null | undefined): string | null {
  return raw !== null && raw !== undefined && COUNTRY.test(raw) ? raw : null;
}

function countriesOf(
  records: Iterable<{ country: string | null }>,
): string[] {
  const seen = new Set<string>();
  for (const record of records) {
    if (record.country !== null) seen.add(record.country);
  }
  return [...seen].sort().slice(0, MAX_COUNTRIES);
}

/** The local store: exactly one Map, entries pruned by TTL on every beat. */
export class MemoryStore implements PresenceStore {
  private entries = new Map<string, { country: string | null; seenAt: number }>();

  async beat(token: string, country: string | null, now: number): Promise<PresenceSnapshot> {
    this.prune(now);
    // delete-then-set keeps Map order as last-seen order, so the eviction
    // below always drops the quietest tab.
    this.entries.delete(token);
    this.entries.set(token, { country, seenAt: now });
    while (this.entries.size > MAX_LIVE_TOKENS) {
      const oldest = this.entries.keys().next();
      if (oldest.done) break;
      this.entries.delete(oldest.value);
    }
    return { count: this.entries.size, countries: countriesOf(this.entries.values()) };
  }

  private prune(now: number) {
    for (const [token, record] of this.entries) {
      if (now - record.seenAt > PRESENCE_TTL_MS) this.entries.delete(token);
    }
  }
}

/** The production store: Upstash REST, no SDK — two keys and the same TTL. */
export class UpstashStore implements PresenceStore {
  private readonly url: string;
  private readonly credential: string;

  constructor(url: string, credential: string) {
    this.url = url;
    this.credential = credential;
  }

  async beat(token: string, country: string | null, now: number): Promise<PresenceSnapshot> {
    const floor = now - PRESENCE_TTL_MS;
    const commands: Array<Array<string | number>> = [
      ["ZADD", "presence:seen", now, token],
      ["ZREMRANGEBYSCORE", "presence:seen", "-inf", String(floor)],
      ["ZRANGE", "presence:seen", "0", "-1"],
    ];
    if (country !== null) commands.push(["HSET", "presence:geo", token, country]);
    commands.push(["HGETALL", "presence:geo"]);

    const results = await this.run(commands);
    const liveTokens = asStringArray(results[2]?.result);
    const live = new Set(liveTokens);
    const geo = asStringMap(results[results.length - 1]?.result);
    const countries = countriesOf(
      liveTokens.map((liveToken) => ({ country: geo[liveToken] ?? null })),
    );

    const departed = Object.keys(geo).filter((key) => !live.has(key));
    if (departed.length > 0) {
      // A token whose TTL has passed leaves with its country, so what is
      // stored is exactly the set of tabs present this minute. A failed sweep
      // heals itself on the next beat.
      await this.run([["HDEL", "presence:geo", ...departed]]).catch(() => undefined);
    }
    return { count: liveTokens.length, countries };
  }

  private async run(
    commands: Array<Array<string | number>>,
  ): Promise<Array<{ result?: unknown; error?: string }>> {
    const response = await fetch(this.url, {
      method: "POST",
      headers: {
        authorization: `Bearer ${this.credential}`,
        "content-type": "application/json",
      },
      body: JSON.stringify(commands),
      cache: "no-store",
    });
    if (!response.ok) throw new Error(`presence: upstash ${response.status}`);
    const payload = (await response.json()) as Array<{ result?: unknown; error?: string }>;
    if (!Array.isArray(payload) || payload.some((entry) => entry?.error)) {
      throw new Error("presence: upstash command failed");
    }
    return payload;
  }
}

function asStringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

/** Upstash answers an empty HGETALL with `{}` and a filled one with a flat map. */
function asStringMap(value: unknown): Record<string, string> {
  if (Array.isArray(value) || typeof value !== "object" || value === null) return {};
  const map: Record<string, string> = {};
  for (const [key, item] of Object.entries(value)) {
    if (typeof item === "string") map[key] = item;
  }
  return map;
}

let chosen: PresenceStore | null | undefined;

/**
 * Upstash when the credentials exist; otherwise memory off Vercel and nothing
 * on it. Chosen once per process because the answer cannot change while it
 * runs.
 */
export function presenceStore(): PresenceStore | null {
  if (chosen !== undefined) return chosen;
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const credential = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (url && credential) {
    chosen = new UpstashStore(url, credential);
  } else {
    chosen = process.env.VERCEL ? null : new MemoryStore();
  }
  return chosen;
}
