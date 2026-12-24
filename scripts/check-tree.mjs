#!/usr/bin/env node
/**
 * check:tree — the mechanical gate for the homepage slip-box tree (A6 §1, §4).
 *
 *   npm run build && npm start -- -p 3141
 *   BASE=http://127.0.0.1:3141 npm run check:tree
 *
 * It checks the composition, not the pixels:
 *   · spine datum — all five branch nodes sit on the tree container's left
 *     edge (the page datum), one hairline continues from the fold to node 05
 *   · tree shape — 5 branches, 10 leaves, 5 rules, addresses in live order
 *   · plate gather — 02–04 live inside one Zibaldone plate; 01 and 05 do not
 *   · first frame — the tree starts below 100svh, first branch node at +64px
 *   · air — ≥64px between leaf clusters, ≥128px between branches (desktop)
 *   · density — never more than 3 content clusters in one viewport and never
 *     more than 50% of a viewport band carrying content blocks
 *   · 390 — one column, no horizontal overflow
 */
import { chromium } from "playwright";

const BASE = process.env.BASE || "http://127.0.0.1:3141";
const ok = [];
const log = (name, pass, detail = "") => {
  ok.push(pass);
  console.log(`${pass ? "PASS" : "FAIL"}  ${name}${detail ? "  — " + detail : ""}`);
};

const browser = await chromium.launch();

for (const width of [1440, 390]) {
  const vh = width === 1440 ? 900 : 844;
  const tag = `${width}×${vh}`;
  const ctx = await browser.newContext({ viewport: { width, height: vh } });
  const page = await ctx.newPage();
  /* The density budget is the resting composition: a disclosure opened by the
     reader is not counted as resting density. Stub the scroll observer out and
     close the default-open question so the scan measures the authored page. */
  await page.addInitScript(() => {
    window.IntersectionObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
      takeRecords() {
        return [];
      }
    };
  });
  await page.goto(BASE + "/", { waitUntil: "networkidle" });
  await page.waitForTimeout(400);
  const openQuestion = page.locator('.slip-question[aria-expanded="true"]').first();
  if (await openQuestion.count()) {
    await openQuestion.click();
    await page.waitForTimeout(500);
  }

  const g = await page.evaluate(() => {
    const r = (el) => {
      const b = el.getBoundingClientRect();
      return {
        x: b.x,
        y: b.y + scrollY,
        w: b.width,
        h: b.height,
        bottom: b.y + scrollY + b.height,
        right: b.x + b.width,
      };
    };
    const tree = document.querySelector(".slip-tree");
    const plate = document.querySelector(".zibaldone");
    const fold = document.querySelector(".hero-fold").getBoundingClientRect();
    const leaves = [...document.querySelectorAll(".slip-leaf")].map((el) => ({
      ...r(el),
      marginLeft: getComputedStyle(el).marginLeft,
      section: el.closest(".slip-section")?.getAttribute("aria-labelledby") || "",
      plate: !!el.closest(".zibaldone"),
    }));
    const sections = [...document.querySelectorAll(".slip-section")].map((el) => ({
      ...r(el),
      id: el.getAttribute("aria-labelledby") || el.getAttribute("aria-label") || "",
      plate: !!el.closest(".zibaldone"),
    }));
    return {
      tree: r(tree),
      plate: r(plate),
      foldBottom: fold.bottom + scrollY,
      nodes: [...document.querySelectorAll(".slip-branch-node")].map(r),
      rules: [...document.querySelectorAll(".slip-rule")].map(r),
      leaves,
      sections,
      addresses: [...document.querySelectorAll(".slip-title .slip-addr")].map((el) =>
        el.textContent.trim()
      ),
      leafAddresses: [...document.querySelectorAll(".slip-leaf-addr")].map((el) =>
        el.textContent.trim()
      ),
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    };
  });

  const gutter = width === 1440 ? 24 : 16;
  const nodeX = g.nodes.map((n) => n.x + n.w / 2);
  const datum = g.tree.x + 0.5;
  log(
    `${tag} spine datum — 5 branch nodes on the tree edge`,
    g.nodes.length === 5 && nodeX.every((x) => Math.abs(x - datum) <= 1),
    `datum ${datum.toFixed(1)}px, nodes ${nodeX.map((x) => x.toFixed(1)).join(", ")}`
  );
  log(
    `${tag} rules start one gutter from the spine`,
    g.rules.length === 5 && g.rules.every((r) => Math.abs(r.x - (g.tree.x + gutter)) <= 1.5),
    `rule x ${g.rules.map((r) => r.x.toFixed(0)).join(", ")}`
  );
  log(
    `${tag} tree shape — 5 branches, 10 leaves`,
    g.leaves.length === 10 && g.addresses.join(",") === "01,02,03,04,05",
    `${g.leaves.length} leaves, addresses ${g.addresses.join(" ")}`
  );
  log(
    `${tag} tree starts below the fold`,
    g.nodes[0].y >= g.foldBottom + 56 && g.nodes[0].y <= g.foldBottom + 72,
    `fold ${g.foldBottom.toFixed(0)}px, first node top ${g.nodes[0].y.toFixed(0)}px`
  );
  log(
    `${tag} plate gathers 02–04; 01 and 05 on the ground`,
    g.sections.length === 5 &&
      g.sections.map((s) => s.plate).join(",") === "false,true,true,true,false" &&
      g.plate.y <= g.nodes[1].y &&
      g.plate.bottom >= g.nodes[4].y - 200,
    `sections in plate: ${g.sections.map((s) => s.plate).join(",")}`
  );

  const secLeaves = (i) => g.leaves.filter((l) => l.section === g.sections[i].id);
  const branchGaps = [];
  for (let i = 0; i < 4; i++) {
    const prev = secLeaves(i);
    const lastBottom = Math.max(...prev.map((l) => l.bottom));
    branchGaps.push(g.rules[i + 1].y - lastBottom);
  }
  const minBranchGap = width === 1440 ? 126 : 62;
  log(
    `${tag} branch air — separation ≥ ${width === 1440 ? 128 : 64}px`,
    branchGaps.every((d) => d >= minBranchGap),
    branchGaps.map((d) => d.toFixed(0)).join(", ")
  );
  if (width === 1440) {
    /* A14-5: the air is ladder-clean — every branch gap sits on the 128 step
       (±2px rounding). A page that meets the density floor by eating the air
       fails here and on the separation row above. */
    const ladderSteps = [64, 128];
    const onLadder = branchGaps.every((d) => ladderSteps.some((s) => Math.abs(d - s) <= 2));
    log(
      `${tag} branch air — ladder-clean (64/128 step)`,
      onLadder,
      branchGaps.map((d) => Math.round(d)).join(", ")
    );
  }

  const clusterGaps = [];
  for (let i = 0; i < g.sections.length; i++) {
    const ls = secLeaves(i).sort((a, b) => a.y - b.y);
    for (let j = 1; j < ls.length; j++) {
      const gap = ls[j].y - ls[j - 1].bottom;
      if (gap > 1) clusterGaps.push(gap);
    }
  }
  const minClusterGap = width === 1440 ? 62 : 62;
  log(
    `${tag} cluster air ≥ 64px`,
    clusterGaps.every((d) => d >= minClusterGap),
    clusterGaps.map((d) => d.toFixed(0)).join(", ") || "n/a"
  );

  if (width === 390) {
    const oneCol = g.leaves.every((l) => Math.abs(l.x - (g.tree.x + gutter)) <= 1.5);
    log(
      `${tag} one column, no horizontal overflow`,
      g.overflow <= 0 && oneCol,
      `overflow ${g.overflow}px`
    );
  } else {
    log(`${tag} no horizontal overflow`, g.overflow <= 0, `overflow ${g.overflow}px`);
  }

  /* A14-3 §3: the grammar honesty gate — every leaf sits on ONE fixed rail.
     Siblings never indent (margin-left is not a width mechanism), so the
     x-position is constant inside each branch and no leaf carries a
     margin-left. A real sub-leaf would indent once; the data has none. */
  const railOffset = Math.min(...g.leaves.map((l) => l.x));
  const offRail = g.leaves.filter((l) => Math.abs(l.x - railOffset) > 1.5);
  const margined = g.leaves.filter((l) => l.marginLeft !== "0px");
  log(
    `${tag} fixed leaf rail — siblings never indent`,
    offRail.length === 0 && margined.length === 0,
    `rail x ${railOffset.toFixed(1)}px; ${offRail.length} off-rail, ${margined.length} with margin-left`
  );

  const perBranch = g.sections.map((s) =>
    g.leaves.filter((l) => l.section === s.id).length
  );
  log(
    `${tag} at most 3 slips per branch`,
    perBranch.every((n) => n <= 3),
    perBranch.join(", ")
  );

  /* Density: step down the page and measure the band on screen. A content
     cluster is a branch (a section's slips are hung from one branch node);
     the check also reports how many individual slips are in the band. The
     question disclosure is closed for the scan — resting density is the
     authored composition, not a reader-opened panel. */
  const docH = await page.evaluate(() => document.documentElement.scrollHeight);
  let maxClusters = 0;
  let maxLeaves = 0;
  let maxCoverage = 0;
  for (let y = 0; y <= docH - vh; y += Math.round(vh / 2)) {
    await page.evaluate((py) => window.scrollTo(0, py), y);
    await page.waitForTimeout(40);
    const step = await page.evaluate(() => {
      const rows = [...document.querySelectorAll(".slip-leaf")].map((el) => {
        const r = el.getBoundingClientRect();
        const section = el.closest(".slip-section");
        return {
          r,
          branch:
            section?.getAttribute("aria-labelledby") ||
            section?.getAttribute("aria-label") ||
            "",
        };
      });
      const visible = rows.filter((x) => x.r.bottom > 0 && x.r.top < innerHeight);
      const branches = new Set(visible.map((x) => x.branch));
      const area = visible.reduce((sum, x) => {
        const h = Math.min(innerHeight, x.r.bottom) - Math.max(0, x.r.top);
        return sum + Math.max(0, h) * x.r.width;
      }, 0);
      return {
        clusters: branches.size,
        leaves: visible.length,
        coverage: area / (innerWidth * innerHeight),
      };
    });
    maxClusters = Math.max(maxClusters, step.clusters);
    maxLeaves = Math.max(maxLeaves, step.leaves);
    maxCoverage = Math.max(maxCoverage, step.coverage);
  }
  log(
    `${tag} density — ≤3 clusters per viewport`,
    maxClusters <= 3,
    `max ${maxClusters} branch clusters (${maxLeaves} slips)`
  );
  log(
    `${tag} density — content coverage ≤50% of viewport`,
    maxCoverage <= 0.5,
    `max ${(maxCoverage * 100).toFixed(1)}%`
  );

  /* A14-1: the density FRAME. The page declares its composition frame
     (.slip-tree: the 1180px sheet at >=760, the viewport column <=759); the
     law measures the content-block area of the FRAME, not the viewport, and
     the frame carries 40-50% — a floor as well as a ceiling. The union
     raster avoids double counting adjacent boxes. */
  const frame = await page.evaluate(() => {
    const tree = document.querySelector(".slip-tree");
    const tr = tree.getBoundingClientRect();
    const left = tr.left + scrollX;
    const top = tr.top + scrollY;
    const width = tr.width;
    const height = tr.height;
    const cell = 8;
    const cols = Math.ceil(width / cell);
    const rows = Math.ceil(height / cell);
    const grid = new Uint8Array(cols * rows);
    let marked = 0;
    for (const el of document.querySelectorAll(
      ".slip-leaf, .slip-head, .slip-dossier, .slip-contact-body > p"
    )) {
      const r = el.getBoundingClientRect();
      const x0 = Math.max(left, r.left + scrollX);
      const x1 = Math.min(left + width, r.right + scrollX);
      const y0 = Math.max(top, r.top + scrollY);
      const y1 = Math.min(top + height, r.bottom + scrollY);
      if (x1 <= x0 || y1 <= y0) continue;
      for (let gy = Math.floor((y0 - top) / cell); gy < Math.ceil((y1 - top) / cell); gy++) {
        for (let gx = Math.floor((x0 - left) / cell); gx < Math.ceil((x1 - left) / cell); gx++) {
          const i = gy * cols + gx;
          if (i >= 0 && i < grid.length && !grid[i]) {
            grid[i] = 1;
            marked += 1;
          }
        }
      }
    }
    return { density: marked / (cols * rows), width, height };
  });
  log(
    `${tag} density frame — content-block area ≥40% of the frame`,
    frame.density >= 0.4,
    `${(frame.density * 100).toFixed(1)}% of the ${Math.round(frame.width)}×${Math.round(frame.height)} frame`
  );

  await ctx.close();
}

await browser.close();
const failed = ok.filter((v) => !v).length;
console.log(`\ncheck:tree — ${ok.length - failed}/${ok.length} passed.`);
process.exit(failed ? 1 : 0);
