#!/usr/bin/env node
/**
 * check:contrast-ratchet:all — the seven master routes through the painted
 * contrast ratchet, one pass, one log per route.
 *
 * `scripts/check-contrast-ratchet.mjs` takes one ROUTES value per run and
 * compares each route against its own entry in
 * `scripts/contrast-painted-baseline.json`. This runner invokes it once per
 * route in the fixed master order, writes each route's full output to its own
 * log, and exits non-zero if any route fails.
 *
 *   npm run check:contrast-ratchet:all
 *   BASE=http://127.0.0.1:3141 npm run check:contrast-ratchet:all
 *   LOG_DIR=~/ratchet-logs npm run check:contrast-ratchet:all
 *
 * Env
 *   BASE      target origin. Unset = start one `next start` for the whole pass
 *             and stop it at the end; set = use it and start nothing.
 *   WIDTHS    passed through, default 390,768,1440,1920
 *   THEMES    passed through, default dark,paper
 *   LOG_DIR   directory for the per-route logs. Default a fresh temp dir,
 *             printed at the end; never inside the repo.
 *   ROUTES    override the route list (comma-separated). Default the seven
 *             masters in fixed order: /explorations,/,/about,/gallery,/journey,
 *             /socials,/projects.
 */
import { spawn } from "node:child_process";
import { closeSync, mkdirSync, openSync, writeSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, "..");
const ROUTES = (process.env.ROUTES || "/explorations,/,/about,/gallery,/journey,/socials,/projects")
  .split(",")
  .map((r) => r.trim())
  .filter(Boolean);
const LOG_DIR =
  process.env.LOG_DIR ||
  join(tmpdir(), `contrast-ratchet-all-${new Date().toISOString().replace(/[:.]/g, "-")}`);

mkdirSync(LOG_DIR, { recursive: true });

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

function slug(route) {
  return route === "/" ? "root" : route.replace(/^\/+/, "").replace(/\/+/g, "-");
}

const base = await ensureServer();
const results = [];
try {
  for (const route of ROUTES) {
    const logPath = join(LOG_DIR, `${slug(route)}.log`);
    const fd = openSync(logPath, "w");
    const started = Date.now();
    let code;
    try {
      code = await new Promise((resolve) => {
        const child = spawn(process.execPath, [join(HERE, "check-contrast-ratchet.mjs")], {
          stdio: ["ignore", "pipe", "pipe"],
          env: { ...process.env, BASE: base, ROUTES: route },
        });
        child.stdout.on("data", (d) => {
          writeSync(fd, d);
          process.stdout.write(d);
        });
        child.stderr.on("data", (d) => {
          writeSync(fd, d);
          process.stderr.write(d);
        });
        child.on("error", (err) => {
          writeSync(fd, `${err.message}\n`);
          resolve(1);
        });
        child.on("close", (c) => resolve(c ?? 1));
      });
    } finally {
      closeSync(fd);
    }
    results.push({ route, code, logPath, seconds: ((Date.now() - started) / 1000).toFixed(1) });
  }
} finally {
  stopServer();
}

console.log(`\ncheck:contrast-ratchet:all — ${results.length}-route pass, logs in ${LOG_DIR}\n`);
for (const r of results) {
  console.log(`  ${r.code === 0 ? "pass" : "FAIL"}  ${r.route.padEnd(14)}  ${r.seconds}s  ${r.logPath}`);
}
const failed = results.filter((r) => r.code !== 0);
if (failed.length) {
  console.error(
    `\ncheck:contrast-ratchet:all — ${failed.length} route(s) failed: ${failed.map((r) => r.route).join(", ")}\n`
  );
  process.exit(failed.some((r) => r.code === 2) ? 2 : 1);
}
console.log(`\ncheck:contrast-ratchet:all — clean on all ${results.length} routes.`);
