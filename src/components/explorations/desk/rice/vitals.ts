/**
 * The parts of the machine that actually move: uptime, memory in use, and how
 * hard the CPU is working.
 *
 * Everything here is a pure function of two datums — the moment the machine
 * booted and the moment this session first asked — so a value is stable between
 * re-renders and a reload continues the same story instead of restarting it.
 * Both datums live in sessionStorage, which is the session's scope: a new tab
 * begins again at the stated baseline. Nothing here runs on a frame; a caller
 * decides when to sample.
 */

const BOOT_KEY = "ryoku:boot";
const DRIFT_KEY = "ryoku:drift";

/** Where RYOKU stood when the desktop was first opened: 1 day, 7 hours, 19 mins. */
const BASELINE_UPTIME_MS = ((24 + 7) * 60 + 19) * 60_000;

/** Usable RAM on the 48 GiB machine, as fastfetch reports it. */
export const MEMORY_TOTAL = 46.75;

export interface Vitals {
  uptime: string;
  memoryUsed: number;
  memoryPercent: number;
  cpuLoad: number;
}

let boot = 0;
let drift = 0;
let ready = false;
let snapshot: Vitals | null = null;

function readNumber(key: string): number | null {
  try {
    const raw = window.sessionStorage.getItem(key);
    if (raw === null) return null;
    const n = Number(raw);
    return Number.isFinite(n) ? n : null;
  } catch {
    return null;
  }
}

function writeNumber(key: string, value: number) {
  try {
    window.sessionStorage.setItem(key, String(value));
  } catch {
    // Storage can be denied (private mode); the values still compute for this page.
  }
}

function start() {
  if (ready || typeof window === "undefined") return;
  const now = Date.now();
  boot = readNumber(BOOT_KEY) ?? now - BASELINE_UPTIME_MS;
  drift = readNumber(DRIFT_KEY) ?? now;
  writeNumber(BOOT_KEY, boot);
  writeNumber(DRIFT_KEY, drift);
  ready = true;
}

/** "2 days, 3 hours, 41 mins" — the way uptime and neofetch say it. */
export function formatUptime(seconds: number): string {
  let s = Math.max(0, Math.floor(seconds));
  const days = Math.floor(s / 86400);
  s -= days * 86400;
  const hours = Math.floor(s / 3600);
  s -= hours * 3600;
  const mins = Math.floor(s / 60);
  const out: string[] = [];
  if (days > 0) out.push(`${days} ${days === 1 ? "day" : "days"}`);
  out.push(`${hours} ${hours === 1 ? "hour" : "hours"}`);
  out.push(`${mins} ${mins === 1 ? "min" : "mins"}`);
  return out.join(", ");
}

function compute(now: number): Vitals {
  start();
  const t = (now - drift) / 1000;

  // A desktop with a browser and a few apps open, drifting in a believable
  // band around 24.7 GiB. Three slow sine waves never repeat on a short cycle,
  // so the figure moves without ever jumping.
  const used = 24.71 + 0.85 * Math.sin(t / 47) + 0.42 * Math.sin(t / 13 + 1.7) + 0.16 * Math.sin(t / 3.1 + 0.4);
  const memoryUsed = Math.round(used * 100) / 100;
  const memoryPercent = Math.round((memoryUsed / MEMORY_TOTAL) * 100);

  // Load average as a percentage, on a slower tick than memory so the two
  // don't breathe together.
  const raw = 30 + 15 * Math.sin(t / 29 + 0.6) + 7 * Math.sin(t / 7.5 + 2.1);
  const cpuLoad = Math.min(99, Math.max(4, Math.round(raw)));

  snapshot = { uptime: formatUptime((now - boot) / 1000), memoryUsed, memoryPercent, cpuLoad };
  return snapshot;
}

/** The last computed sample, taken at import if none exists yet. */
export function current(): Vitals {
  return snapshot ?? compute(Date.now());
}

/** Sample afresh, keeping the datums. The caller decides the cadence. */
export function stayFresh(): Vitals {
  return compute(Date.now());
}

/** Uptime as it reads right now — for a command that answers at call time. */
export function uptimeNow(): string {
  start();
  return formatUptime((Date.now() - boot) / 1000);
}
