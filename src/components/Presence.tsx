'use client';

import { useEffect, useState } from "react";

/**
 * The reading counter in the footer's fine print.
 *
 * Every tab carries one random token that lives and dies with the tab: it is
 * written to sessionStorage (cleared the moment the tab closes, so it never
 * follows anyone to the next session) and sent as the only field of the
 * heartbeat. While the tab is visible the component beats every 25 s and
 * rewrites the line in place; hide the tab and the interval stops; lose the
 * network and nothing changes, because the last reading stays on the page.
 * With JavaScript off there is no line at all, and the line arrives at the
 * foot of the footer where growing the page downward moves nothing.
 */

const BEAT_MS = 25_000;
const TOKEN_KEY = "ryzhe:presence";
const TOKEN = /^[0-9a-f-]{16,64}$/i;
const COUNTRY = /^[A-Z]{2}$/;
const MAX_COUNTRIES = 12;

type Snapshot = { count: number; countries: string[] };

let fallbackToken: string | null = null;

/** A random token, never derived from anything the device or the session says. */
function newToken(): string {
  try {
    return crypto.randomUUID();
  } catch {
    const bytes = new Uint8Array(16);
    crypto.getRandomValues(bytes);
    return [...bytes].map((byte) => byte.toString(16).padStart(2, "0")).join("");
  }
}

function tabToken(): string {
  try {
    const stored = sessionStorage.getItem(TOKEN_KEY);
    if (stored !== null && TOKEN.test(stored)) return stored;
    const token = newToken();
    sessionStorage.setItem(TOKEN_KEY, token);
    return token;
  } catch {
    // Storage refused (some private modes): the token then lives exactly as
    // long as the document, which is still within one tab.
    fallbackToken ??= newToken();
    return fallbackToken;
  }
}

export function Presence() {
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);

  useEffect(() => {
    const token = tabToken();
    let timer: number | null = null;
    let mounted = true;
    // A deployment with no store answers 204 (or 503 when its store fails) for
    // good, so one answer is the whole answer: stop beating instead of asking
    // every 25 s forever.
    let refused = false;

    const beat = async () => {
      if (refused) return;
      try {
        const response = await fetch("/api/presence", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ token }),
        });
        if (response.status === 204 || response.status === 503) {
          refused = true;
          if (timer !== null) {
            window.clearInterval(timer);
            timer = null;
          }
          return;
        }
        if (!response.ok) return;
        const data = (await response.json()) as Partial<Snapshot> | null;
        if (!mounted || typeof data?.count !== "number") return;
        const countries = Array.isArray(data.countries)
          ? data.countries.filter((code): code is string => typeof code === "string" && COUNTRY.test(code)).slice(0, MAX_COUNTRIES)
          : [];
        setSnapshot({ count: data.count, countries });
      } catch {
        // No network, server asleep: the line keeps its last reading.
      }
    };

    const sync = () => {
      if (refused) return;
      const active = mounted && document.visibilityState === "visible";
      if (active && timer === null) {
        void beat();
        timer = window.setInterval(() => void beat(), BEAT_MS);
      } else if (!active && timer !== null) {
        window.clearInterval(timer);
        timer = null;
      }
    };

    document.addEventListener("visibilitychange", sync);
    sync();
    return () => {
      mounted = false;
      document.removeEventListener("visibilitychange", sync);
      if (timer !== null) window.clearInterval(timer);
    };
  }, []);

  if (snapshot === null) return null;
  const codes = snapshot.countries;

  return (
    <p className="mt-4 text-caption text-ink-muted">
      <span className="font-mono text-data">{snapshot.count}</span> reading now
      {codes.length > 0 && (
        <>
          {" — "}
          <span className="font-mono text-data">{codes.join(", ")}</span>
        </>
      )}
      . A country-level, cookie-free count of who is reading right now.
    </p>
  );
}
