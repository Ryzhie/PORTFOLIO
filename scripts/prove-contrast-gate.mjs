#!/usr/bin/env node
/**
 * prove:contrast-gate — watch the painted gate fail on the defect it exists for.
 *
 * PROT-166 found 53–70 invisible text runs per width on the dark theme while
 * `npm run check:contrast` was green. That gate compares ink against the
 * surfaces it knows about, read out of `globals.css`; it cannot see a token that
 * is fine sitting on a surface that is not. The painted gate exists because of
 * that blind spot, and a gate nobody has seen fail is a gate nobody trusts.
 *
 * So this re-creates the defect on purpose: it appends a rule that paints the
 * reading surfaces with a literal `rgb()` — a surface `check:contrast` cannot
 * see, because that gate reads ink/surface pairs out of the theme block, and a
 * surface the token gate cannot see either, because it scans CSS for hex,
 * font-size and border-radius and nothing else. Then it asserts the two gates
 * disagree:
 *
 *   npm run check:contrast          → still passes (no token changed)
 *   npm run check:contrast-ratchet  → fails on dark at 1440
 *
 * Then it restores the file and rebuilds, so the tree is left exactly as found.
 *
 *   npm run prove:contrast-gate
 *
 * Cost: two production builds plus one 1440/dark combo — about 45 s on pzyche
 * with a warm `.next`, about three minutes cold. It appends to
 * `src/app/globals.css` and restores it in a `finally`, but a hard kill
 * (SIGKILL, a closed terminal) skips the restore: if you interrupt it, look for
 * the `PROVE:CONTRAST-GATE` block at the end of globals.css and delete it.
 */
import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, "..");
const CSS = join(ROOT, "src", "app", "globals.css");

for (const f of ["check-contrast-pixels.mjs", "check-contrast-ratchet.mjs"]) {
  if (!existsSync(join(HERE, f))) {
    console.error(`prove:contrast-gate — scripts/${f} is missing; the gate is not installed.`);
    process.exit(2);
  }
}

const original = readFileSync(CSS, "utf8");

/* PROT-166's defect was body copy sitting on a surface `check:contrast` does not
   know about — that gate reads ink/surface pairs out of the theme block, so a
   surface painted anywhere else is invisible to it. This paints one, in a
   literal `rgb()` the token gate does not scan for either (it looks for hex,
   font-size and border-radius in CSS), so the two gates must disagree. */
const BREAK_RULE = `
/* PROVE:CONTRAST-GATE — a reading surface neither token gate can see.
   Appended by scripts/prove-contrast-gate.mjs and removed again in its
   \`finally\`. If you are reading this in a committed file, a proof run was
   killed before it could restore the tree: delete this block. */
.thread-scope > * {
  background: rgb(210, 210, 207) !important;
}
`;

const breakGround = (css) => css + BREAK_RULE;

const run = (cmd, args, env = {}) => {
  const r = spawnSync(cmd, args, {
    cwd: ROOT,
    stdio: "pipe",
    encoding: "utf8",
    env: { ...process.env, ...env },
  });
  return { code: r.status ?? 1, out: `${r.stdout ?? ""}${r.stderr ?? ""}` };
};

let verdict = 1;
try {
  console.log("prove:contrast-gate — painting a reading surface neither token gate can see\n");
  writeFileSync(CSS, breakGround(original));

  console.log("  building the broken head…");
  const build = run("npm", ["run", "build"]);
  if (build.code !== 0) {
    console.error("  the broken head does not build — the proof cannot run\n");
    console.error(build.out.split("\n").slice(-20).join("\n"));
    throw new Error("build failed");
  }

  /* A gate that did not run is not a gate that failed. Every assertion below
     checks for the gate's own output before it reads the exit code, because
     `npm error Missing script` also exits 1 and would otherwise read as a pass. */
  console.log("  npm run check:contrast — the token gate");
  const tokens = run("npm", ["run", "check:contrast"]);
  const tokensRan = tokens.out.includes("All text/surface pairs pass");
  console.log(
    `    exit ${tokens.code} — ${
      !tokensRan
        ? "DID NOT RUN (no verdict line in its output)"
        : tokens.code === 0
          ? "PASS (blind, as expected)"
          : "FAIL (unexpected: the token gate saw it)"
    }`
  );

  console.log("  npm run check:contrast-ratchet — the painted gate, 1440/dark");
  const painted = run("npm", ["run", "check:contrast-ratchet"], {
    WIDTHS: "1440",
    THEMES: "dark",
    ROUTES: "/",
  });
  const paintedRan = painted.out.includes("check:contrast-ratchet —");
  const paintedFailedOnPolicy = painted.out.includes("failure(s)");
  for (const l of painted.out.split("\n").filter((l) => /FAIL|below|dark|ratchet|error/.test(l)).slice(-8))
    console.log(`    ${l.trim()}`);
  console.log(
    `    exit ${painted.code} — ${
      !paintedRan
        ? "DID NOT RUN (the ratchet printed no table)"
        : painted.code !== 0 && paintedFailedOnPolicy
          ? "FAIL on the contrast floor (as expected)"
          : painted.code !== 0
            ? "FAILED FOR ANOTHER REASON (not a contrast verdict)"
            : "PASS (unexpected: the painted gate missed it)"
    }`
  );

  const diverged = tokensRan && tokens.code === 0 && paintedRan && paintedFailedOnPolicy && painted.code !== 0;
  console.log(
    `\nprove:contrast-gate — ${
      diverged
        ? "the gates disagree exactly as they must: the token gate is blind to it, the painted gate catches it."
        : "the gates did NOT diverge — the painted gate is not doing its job."
    }`
  );
  verdict = diverged ? 0 : 1;
} catch (e) {
  console.error(`\nprove:contrast-gate — ${e.message}`);
  verdict = 2;
} finally {
  writeFileSync(CSS, original);
  console.log("\n  ground restored; rebuilding so .next matches the tree…");
  const rebuild = run("npm", ["run", "build"]);
  console.log(`  rebuild exit ${rebuild.code}`);
  if (rebuild.code !== 0) verdict = 2;
}

process.exit(verdict);
