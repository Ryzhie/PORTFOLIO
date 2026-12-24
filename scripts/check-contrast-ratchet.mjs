#!/usr/bin/env node
/**
 * check:contrast-ratchet — the policy around `check:contrast-pixels`.
 *
 * `scripts/check-contrast-pixels.mjs` (PROT-200) measures the painted pixel and
 * exits 1 on any run below 4.5:1. That is the right floor for a finished site
 * and the wrong gate for this one today: paper's hero still carries copy over
 * the portrait, which belongs to the rebuild and not to a hotfix. A gate that is
 * red on day one gets switched off, so this wraps the measurement in a ratchet:
 *
 *   · dark theme — zero runs below 4.5:1 at every width. Hard fail.
 *   · paper theme — compared against `scripts/contrast-painted-baseline.json`,
 *     which holds one entry per route, and fails only if a route × width's
 *     count grows past its baseline plus a small tolerance. The tolerance is
 *     there because paper's residual is body copy over a photograph, and a
 *     photograph does not render identically twice: the same commit measured 3
 *     and then 5 runs at 1440/paper on the CI runner twenty minutes apart. When
 *     the rebuild fixes the hero, re-record with UPDATE=1 and the baseline
 *     drops to zero; the gate tightens with it.
 *   · non-text marks — the child's own 3:1 floor, hard fail. A reading-bearing
 *     tick that disappears is never a baseline.
 *
 * It also owns the process: with no BASE it starts `next start` on a free port
 * in its own process group and kills that group by PID, so CI can run it as one
 * step and a developer can run it with nothing up.
 *
 *   npm run check:contrast-ratchet
 *   BASE=http://127.0.0.1:3141 npm run check:contrast-ratchet
 *   ROUTES=/about npm run check:contrast-ratchet
 *   UPDATE=1 ROUTES=/about npm run check:contrast-ratchet   # re-record one route
 *
 * Env
 *   BASE      target origin. Unset = start and stop its own server.
 *   ROUTES    comma-separated routes, default `/` — the homepage is where the
 *             shader and the portrait are, and it is the route the CI budget
 *             can afford. Each route needs its own paper baseline entry;
 *             `npm run check:contrast-ratchet:all` runs the seven masters.
 *   WIDTHS    default 390,768,1440,1920
 *   THEMES    default dark,paper
 *   UPDATE    1 = write this run's paper counts into each route's baseline entry
 */
import { spawn } from "node:child_process";
import { existsSync, readFileSync, writeFileSync, mkdtempSync, realpathSync } from "node:fs";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, "..");
const BASELINE_FILE = join(HERE, "contrast-painted-baseline.json");
const FLOOR = 4.5;
/* Zero. The tolerance existed because the old harness scored a run against a
   plate captured at a different scroll position, so the count drifted between
   runs on the same commit (3, then 5, at 1440/paper). The harness now collects
   each run's rect at the stop where it is measured, scores the painted glyph
   against the painted ground, and reports a run it could not find as unpainted
   rather than guessing — three consecutive runs on the same head read the same
   count. There is nothing left for a tolerance to absorb, and a tolerance on a
   stable count only hides the next regression. */
const PAPER_TOLERANCE = Number(process.env.PAPER_TOLERANCE || 0);

const UPDATE_NOTE =
  "Per-route paper baselines: for each route, the count of painted runs below 4.5:1 at each width, measured by scripts/check-contrast-pixels.mjs. PAPER_TOLERANCE is 0, so any route x width that grows past its number fails. Routes not named in an UPDATE=1 run keep their existing entries; re-record one route with UPDATE=1 ROUTES=<route>.";

/* ── the ratchet's arithmetic ──────────────────────────────────────────────
   Kept pure and exported so the verdict can be tested without a browser. */
export function paperBaseline(baseline, route, width) {
  const routeEntry = baseline?.paper?.[route];
  if (!routeEntry || typeof routeEntry !== "object") return undefined;
  const value = routeEntry[String(width)];
  return typeof value === "number" ? value : undefined;
}

export function aggregate(combos) {
  const byKey = new Map();
  for (const c of combos) {
    const key = `${c.route}\u0000${c.width}\u0000${c.theme}`;
    const acc =
      byKey.get(key) ||
      {
        route: c.route,
        width: c.width,
        theme: c.theme,
        runs: 0,
        below45: 0,
        below3: 0,
        chrome: 0,
        unpainted: 0,
        drift: 0,
        worst: null,
        nonTextProbes: 0,
        nonTextBelow3: 0,
      };
    acc.runs += c.runs ?? 0;
    acc.below45 += c.below45 ?? 0;
    acc.below3 += c.below3 ?? 0;
    acc.chrome += c.chrome ?? 0;
    acc.unpainted += c.unpainted ?? 0;
    acc.drift = Math.max(acc.drift, c.drift ?? 0);
    acc.nonTextProbes += c.nonTextProbes ?? 0;
    acc.nonTextBelow3 += c.nonTextBelow3 ?? 0;
    if (typeof c.worst === "number") acc.worst = acc.worst === null ? c.worst : Math.min(acc.worst, c.worst);
    byKey.set(key, acc);
  }
  return [...byKey.values()].sort(
    (a, b) => a.route.localeCompare(b.route) || a.width - b.width || a.theme.localeCompare(b.theme)
  );
}

export function judge(combos, baseline, { tolerance = PAPER_TOLERANCE, floor = FLOOR } = {}) {
  const pairs = aggregate(combos);
  const failures = [];
  const rows = [];
  for (const p of pairs) {
    let allowed;
    let verdict;
    if (p.theme === "dark") {
      allowed = 0;
      verdict = p.below45 === 0 ? "pass" : "FAIL";
      if (p.below45 !== 0)
        failures.push(`${p.route} ${p.width}/dark: ${p.below45} run(s) below ${floor}:1 (floor is 0)`);
    } else {
      allowed = paperBaseline(baseline, p.route, p.width);
      if (allowed === undefined) {
        verdict = "no baseline";
        failures.push(
          `${p.route} ${p.width}/paper: no baseline recorded — run UPDATE=1 ROUTES=${p.route} once to record it`
        );
      } else if (p.below45 > allowed + tolerance) {
        verdict = "FAIL";
        failures.push(
          `${p.route} ${p.width}/paper: ${p.below45} run(s) below ${floor}:1, baseline ${allowed} +${tolerance} tolerance`
        );
      } else {
        verdict = p.below45 < allowed ? "pass (tighter)" : "pass";
      }
    }
    if (p.nonTextBelow3 > 0) {
      verdict = "FAIL";
      failures.push(`${p.route} ${p.width}/${p.theme}: ${p.nonTextBelow3} non-text mark(s) below 3:1`);
    }
    rows.push({ ...p, allowed, verdict });
  }
  return { pairs, rows, failures };
}

export function recordPaper(baseline, pairs) {
  const paper = { ...(baseline?.paper ?? {}) };
  for (const p of pairs) {
    if (p.theme !== "paper") continue;
    paper[p.route] = { ...(paper[p.route] ?? {}), [String(p.width)]: p.below45 };
  }
  return paper;
}

/* ── the server ────────────────────────────────────────────────────────────
   A gate that needs a server it cannot start only runs on the machine of
   whoever remembered to start one. */
let server = null;
async function ensureServer() {
  if (process.env.BASE) return process.env.BASE.replace(/\/$/, "");
  const port = 3400 + Math.floor(Math.random() * 200);
  const base = `http://127.0.0.1:${port}`;
  server = spawn(
    process.execPath,
    [join(ROOT, "node_modules", "next", "dist", "bin", "next"), "start", "-p", String(port)],
    { stdio: "ignore", detached: true }
  );
  const deadline = Date.now() + 90_000;
  while (Date.now() < deadline) {
    try {
      const r = await fetch(base + "/", { signal: AbortSignal.timeout(2000) });
      if (r.ok) return base;
    } catch {}
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`server did not answer on ${base} within 90s`);
}
function stopServer() {
  if (!server) return;
  try {
    process.kill(-server.pid, "SIGTERM");
  } catch {}
  server = null;
}

async function main() {
  const UPDATE = process.env.UPDATE === "1";
  const WIDTHS = (process.env.WIDTHS || "390,768,1440,1920").split(",").map((n) => Number(n.trim()));
  const THEMES = (process.env.THEMES || "dark,paper").split(",").map((t) => t.trim());
  const ROUTES = process.env.ROUTES || "/";

  /* ── run the measurement ─────────────────────────────────────────────────*/
  const base = await ensureServer();
  const summaryPath = join(mkdtempSync(join(tmpdir(), "contrast-ratchet-")), "summary.json");
  let childCode = 0;
  try {
    childCode = await new Promise((resolve) => {
      const child = spawn(process.execPath, [join(HERE, "check-contrast-pixels.mjs")], {
        stdio: "inherit",
        env: {
          ...process.env,
          BASE: base,
          ROUTES,
          WIDTHS: WIDTHS.join(","),
          THEMES: THEMES.join(","),
          SUMMARY: summaryPath,
        },
      });
      child.on("error", () => resolve(1));
      child.on("exit", (code) => resolve(code ?? 1));
    });
  } finally {
    stopServer();
  }

  if (!existsSync(summaryPath)) {
    console.error(
      `\ncheck:contrast-ratchet — the measurement wrote no summary (exit ${childCode}). ` +
        `That is a harness failure, not a contrast verdict.`
    );
    process.exit(2);
  }

  const combos = JSON.parse(readFileSync(summaryPath, "utf8"));
  const routeList = ROUTES.split(",").map((r) => r.trim()).filter(Boolean);

  let baseline = null;
  try {
    baseline = JSON.parse(readFileSync(BASELINE_FILE, "utf8"));
  } catch {}

  const { pairs, rows, failures } = judge(combos, baseline);

  const pad = (s, n) => String(s).padStart(n);
  console.log(
    `\ncheck:contrast-ratchet — composited pixels, ${routeList.join(", ")} × ${WIDTHS.length} widths × ${THEMES.length} themes\n`
  );
  console.log("  route           width  theme   runs  <4.5:1  <3:1  chrome  unpainted   worst   baseline  verdict");
  for (const r of rows) {
    console.log(
      `  ${r.route.padEnd(14)}  ${pad(r.width, 5)}  ${r.theme.padEnd(5)}  ${pad(r.runs, 4)}  ${pad(r.below45, 6)}  ${pad(r.below3, 4)}  ${pad(r.chrome, 6)}  ${pad(r.unpainted, 9)}  ${pad(r.worst === null ? "—" : r.worst + ":1", 7)}  ${pad(r.allowed ?? "—", 8)}  ${r.verdict}`
    );
  }
  const chromeTotal = rows.reduce((n, r) => n + r.chrome, 0);
  if (chromeTotal) {
    console.log(
      `\n  ${chromeTotal} run(s) sat under fixed chrome at their scroll stop and are reported as CHROME, not counted as page failures.`
    );
  }

  if (UPDATE) {
    const paper = recordPaper(baseline, pairs);
    writeFileSync(
      BASELINE_FILE,
      JSON.stringify(
        {
          note: UPDATE_NOTE,
          recorded: new Date().toISOString().slice(0, 10),
          floor: FLOOR,
          routes: Object.keys(paper),
          paper,
        },
        null,
        2
      ) + "\n"
    );
    console.log(
      `\nbaseline recorded for ${routeList.join(", ")}: ${JSON.stringify(
        Object.fromEntries(routeList.map((r) => [r, paper[r]]))
      )}`
    );
  }

  if (failures.length) {
    console.error(`\ncheck:contrast-ratchet — ${failures.length} failure(s)\n`);
    for (const f of failures) console.error(`  ${f}`);
    process.exit(1);
  }
  console.log(
    `\ncheck:contrast-ratchet — clean. Dark is 0 below ${FLOOR}:1 at every width; paper is at or under its baseline; no non-text mark is below 3:1.`
  );
}

const isMain = (() => {
  if (!process.argv[1]) return false;
  try {
    return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
})();
if (isMain) await main();
