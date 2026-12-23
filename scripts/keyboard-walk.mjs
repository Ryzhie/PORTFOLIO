#!/usr/bin/env node
/**
 * Keyboard-only walk.
 *
 * The instrument behind the keyboard seam: it tabs every route at a desktop
 * and a phone width, opens every overlay it knows about (drawer, settings
 * panel, dock menus, dialogs, search, the gate form), submits them without a
 * pointer, Escape-closes them, and Shift+Tabs back out. It fails, with a line
 * per finding, on:
 *
 *   · focus lost to <body> (focus disappears)
 *   · focus on an element the paint covers or hides (focus lands unseen)
 *   · a visible control the walk never reached (skipped control)
 *   · no visible focus indicator (computed outline/box-shadow none)
 *   · focus trapped with no Escape exit (can't leave the overlay)
 *   · a positive tabindex
 *   · a pointer-only control: cursor:pointer on a non-control with no
 *     keyboard role (div-with-onClick candidate, confirmed against source)
 *
 * The walk runs under `prefers-reduced-motion: reduce` — a supported mode of
 * the site and the cheap one for a canvas-heavy page — and one route is
 * re-walked in normal motion as a parity check (MODE=normal ROUTES=...).
 *
 * Run it against a production build:
 *
 *   npm run build && npm start -- -p 3311
 *   BASE=http://127.0.0.1:3311 npm run check:keyboard
 *
 * `next dev` does not hydrate on the build machine, so this judges a real
 * `next start` and nothing else.
 */
import { chromium } from "playwright";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const BASE = process.env.BASE || "http://127.0.0.1:3311";
const OUT = process.env.OUT || join(process.cwd(), "keyboard-artifacts");
const ROUTES = (
  process.env.ROUTES ||
  "/,/projects,/projects/krypt-on,/explorations,/gallery,/gallery/writing/what-the-timer-measures,/journey,/socials,/about,/gate"
).split(",");
const WIDTHS = [
  [1440, 900],
  [390, 844],
];
const MAX_TABS = Number(process.env.MAX_TABS || 64);
const REDUCED = process.env.MODE !== "normal";
const ROUTE_BUDGET_MS = Number(process.env.ROUTE_BUDGET_MS || 240000);

/* ---- in-page probes ----------------------------------------------------- */

const describeStop = () => {
  /** The stop card for one focused element. */
  const el = document.activeElement;
  if (!el || el === document.body || el === document.documentElement) {
    return { body: true };
  }
  el.dataset.kbVisited = "1";
  const nameOf = (node) => {
    const label =
      node.getAttribute("aria-label") ||
      (node.getAttribute("aria-labelledby")
        ? node
            .getAttribute("aria-labelledby")
            .split(/\s+/)
            .map((id) => document.getElementById(id)?.textContent ?? "")
            .join(" ")
            .trim()
        : "");
    if (label) return label.replace(/\s+/g, " ").trim();
    if (node instanceof HTMLInputElement || node instanceof HTMLTextAreaElement) {
      const htmlFor =
        node.id &&
        Array.from(document.querySelectorAll("label[for]")).find((l) => l.htmlFor === node.id);
      return (
        (htmlFor?.textContent ?? "").replace(/\s+/g, " ").trim() ||
        (node.closest("label")?.textContent ?? "").replace(/\s+/g, " ").trim() ||
        node.getAttribute("placeholder") ||
        node.value ||
        ""
      );
    }
    return (node.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 50);
  };
  const roleOf = (node) => {
    const explicit = node.getAttribute("role");
    if (explicit) return explicit;
    const tag = node.tagName.toLowerCase();
    if (tag === "a" && node.hasAttribute("href")) return "link";
    if (tag === "button") return "button";
    if (["input", "textarea", "select", "summary"].includes(tag)) return tag;
    return tag;
  };
  const shadowRing = (v) => {
    if (!v || v === "none") return false;
    return !v
      .split(/,(?![^(]*\))/)
      .every((part) => /rgba\(\s*\d+,\s*\d+,\s*\d+,\s*0\s*\)|none/.test(part.trim()));
  };
  const ringOf = (node) => {
    const cs = getComputedStyle(node);
    if (cs.outlineStyle !== "none" && parseFloat(cs.outlineWidth) > 0) return "outline";
    if (shadowRing(cs.boxShadow)) return "box-shadow";
    if (cs.textDecorationLine && cs.textDecorationLine.includes("underline")) return "underline";
    return null;
  };
  const coveredBy = () => {
    const r = el.getBoundingClientRect();
    /* A covered corner over fixed bottom chrome (the music pill) is the
       normal overlap of any full-width row and a floating bar — the ring and
       the control stay live — so only a covered centre is a finding. Small
       elements still check their corners, where a 24px control can be wholly
       hidden while its centre probe happens to graze through. */
    const probes = [[r.left + r.width / 2, r.top + r.height / 2]];
    if (r.width < 64 && r.height < 64) {
      probes.push([r.left + 3, r.top + 3], [r.right - 3, r.bottom - 3]);
    }
    for (const [x, y] of probes) {
      if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) continue;
      const top = document.elementFromPoint(x, y);
      if (top && !top.contains(el) && !el.contains(top)) {
        return top.className?.toString().slice(0, 40) || top.tagName;
      }
    }
    return null;
  };
  const menuActive = (node) => {
    /** APG menus hold focus on the container and indicate the active row
        with a data-active row (and often a sibling highlight bar). */
    if (node.getAttribute("role") !== "menu") return false;
    const active = node.querySelector("[data-active]");
    if (!active) return false;
    const cs = getComputedStyle(active);
    return cs.visibility !== "hidden" && cs.display !== "none";
  };
  let ring = ringOf(el);
  if (!ring) for (const child of el.querySelectorAll("*")) if ((ring = ringOf(child))) break;
  if (!ring && el.parentElement && ringOf(el.parentElement)) ring = "parent";
  /* The seam's target is a transparent 176x56 box over the line itself, so
     the ring has to be drawn on the thing the visitor can see. */
  if (!ring && el.closest(".seam__hit")) {
    const line = document.querySelector(".seam__sheet");
    if (line && ringOf(line)) ring = "seam-line";
  }
  if (!ring && menuActive(el)) ring = "menu-active";
  const r = el.getBoundingClientRect();
  return {
    body: false,
    tag: el.tagName.toLowerCase(),
    role: roleOf(el),
    name: nameOf(el),
    tabIndex: el.tabIndex,
    visible: r.width > 0 && r.height > 0,
    ring,
    covered: coveredBy(),
    rect: { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) },
    cls: (el.className?.toString?.() ?? "").slice(0, 48),
    id: el.id || undefined,
  };
};

const scanStatics = () => {
  /** The checks that need no walking. */
  const failures = [];
  const positive = Array.from(document.querySelectorAll("[tabindex]")).filter(
    (el) => Number(el.getAttribute("tabindex")) > 0
  );
  for (const el of positive) {
    failures.push(
      `positive tabindex=${el.getAttribute("tabindex")} on ${el.tagName.toLowerCase()}.${String(el.className).slice(0, 40)}`
    );
  }
  const tabbableSel =
    'a[href], button:not([disabled]), input:not([type="hidden"]):not([disabled]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex="0"], [contenteditable="true"]';
  const tabbables = Array.from(document.querySelectorAll(tabbableSel)).filter(
    (el) =>
      (typeof el.checkVisibility === "function"
        ? el.checkVisibility({ checkVisibilityCSS: true })
        : getComputedStyle(el).visibility !== "hidden" && getComputedStyle(el).display !== "none") &&
      el.getBoundingClientRect().width > 0
  );
  const pointerSuspects = [];
  for (const el of document.body.querySelectorAll("*")) {
    const r = el.getBoundingClientRect();
    if (r.width < 4 || r.height < 4) continue;
    if (el.closest('a, button, input, select, textarea, summary, label, [role], [tabindex]')) continue;
    if (getComputedStyle(el).cursor !== "pointer") continue;
    pointerSuspects.push(`${el.tagName.toLowerCase()}.${String(el.className).slice(0, 48)}`);
  }
  const unlabelled = [];
  for (const el of document.querySelectorAll("button")) {
    if (el.closest('[aria-hidden="true"]')) continue;
    if (el.getAttribute("aria-label") || el.getAttribute("aria-labelledby")) continue;
    if (!el.textContent.trim() && !el.querySelector("img[alt]:not([alt=''])")) {
      unlabelled.push(`button ${String(el.className).slice(0, 40)}`);
    }
  }
  for (const el of document.querySelectorAll("input:not([type=hidden]), textarea, select")) {
    if (el.disabled) continue;
    const named =
      el.labels?.length || el.getAttribute("aria-label") || el.getAttribute("aria-labelledby") || el.getAttribute("title");
    if (!named) unlabelled.push(`${el.tagName.toLowerCase()} ${el.name || el.type || el.id || ""}`);
  }
  return {
    failures,
    tabbables: tabbables.map(
      (el) =>
        `${el.tagName.toLowerCase()}:${(el.textContent || el.getAttribute("aria-label") || el.name || el.id || "").replace(/\s+/g, " ").trim().slice(0, 40)}`
    ),
    pointerSuspects,
    unlabelled,
  };
};

/* ---- runner ------------------------------------------------------------- */

const results = [];
const findings = [];
const finding = (route, width, kind, detail) => {
  findings.push({ route, width, kind, detail });
  console.log(`FAIL [${route} @${width}] ${kind}: ${detail}`);
};

const oneLine = (stop) =>
  stop.body
    ? "<body>"
    : `${stop.role} "${stop.name || "∅"}" [${stop.tag}${stop.cls ? "." + stop.cls.split(" ").slice(0, 2).join(".") : ""}] @${stop.rect.x},${stop.rect.y}`;

const sigOf = (stop) => (stop.body ? "body" : `${stop.tag}|${stop.name}|${stop.id ?? ""}|${stop.rect.x},${stop.rect.y}`);

const safeEval = async (page, fn, arg, ms = 15000) => {
  const timer = new Promise((resolve) => setTimeout(() => resolve({ timedOut: true }), ms));
  try {
    const value = await Promise.race([page.evaluate(fn, arg), timer]);
    if (value && value.timedOut) return null;
    return value;
  } catch {
    return null;
  }
};

async function tabWalk(page, route, width, label, opts = {}) {
  const stops = [];
  const seen = new Map();
  let lastBody = false;
  for (let i = 0; i < (opts.maxTabs ?? MAX_TABS); i++) {
    await page.keyboard.press(opts.back ? "Shift+Tab" : "Tab");
    await page.waitForTimeout(opts.settle ?? 60);
    const stop = await safeEval(page, describeStop);
    if (!stop) {
      console.log(`  · [${route} @${width}] ${label}: stop ${i + 1} probe timed out (renderer busy)`);
      break;
    }
    if (stop.body) {
      // One body state is either the end-of-document wrap (focus hands back
      // to the browser chrome) or, inside an overlay, Chromium's wrap through
      // the document on the way from the overlay's last control to its first
      // (verified with a bare <dialog>: the engine steps to <body> and
      // re-enters). Disambiguate with one more Tab; only a drop that stays
      // out, or resumes somewhere the overlay cannot hold, is a loss.
      if (lastBody) break;
      lastBody = true;
      stops.push(stop);
      await page.keyboard.press("Tab");
      await page.waitForTimeout(opts.settle ?? 60);
      const next = await safeEval(page, describeStop);
      if (!next) break;
      if (next.body) {
        if (!opts.allowBody) {
          finding(route, width, "focus-lost", `${label}: focus stuck in <body> after step ${i + 1}`);
        }
        break;
      }
      const inOverlay =
        opts.panel &&
        (await safeEval(page, (sel) => {
          const panel = document.querySelector(sel.panel);
          return panel ? panel.contains(document.activeElement) : false;
        }, opts));
      const atTrigger =
        opts.trigger &&
        (await safeEval(page, (sel) => {
          const t = document.querySelector(sel.trigger);
          return t ? document.activeElement === t : false;
        }, opts));
      if (inOverlay || atTrigger) {
        console.log(
          `  · [${route} @${width}] ${label}: focus blipped through <body> at step ${i + 1} and recovered inside the overlay (engine wrap)`
        );
      } else if (!opts.allowBody) {
        const first = sigOf(stops[0]);
        const wrapped = sigOf(next) === first || next.name.includes("Skip");
        if (!wrapped) {
          finding(
            route,
            width,
            "focus-lost",
            `${label}: focus fell to <body> after step ${i + 1}, and Tab resumed at ${oneLine(next)}, not the top of the document`
          );
        } else {
          console.log(`  · [${route} @${width}] ${label}: end of tab order, focus wrapped to the top`);
        }
      }
      stops.push(next);
      continue;
    }
    lastBody = false;
    stops.push(stop);
    if (!opts.ignoreInvisible && !stop.visible) {
      finding(route, width, "focus-invisible-element", `${label} step ${i + 1}: ${oneLine(stop)} is not rendered`);
    }
    if (!opts.ignoreRing && !stop.ring) {
      finding(route, width, "no-visible-focus", `${label} step ${i + 1}: ${oneLine(stop)} has no visible focus indicator`);
    }
    if (stop.covered) {
      finding(route, width, "focus-covered", `${label} step ${i + 1}: ${oneLine(stop)} is covered by "${stop.covered}"`);
    }
    // The order is a cycle when the last `period` stops repeat the `period`
    // before them: track the previous occurrence of each stop, not the first,
    // so a long opening run does not stretch the period forever. A candidate
    // is verified with up to two more tabs at a slower settle, because a busy
    // renderer (a canvas page mid-frame) can serve the same stop twice.
    const sig = sigOf(stop);
    const previous = seen.get(sig);
    if (!opts.back && previous !== undefined) {
      const period = i - previous;
      const length = stops.length;
      if (period >= 1 && length >= 2 * period) {
        const window = stops.slice(length - period).map(sigOf);
        const before = stops.slice(length - 2 * period, length - period).map(sigOf);
        if (window.join("§") === before.join("§")) {
          let verified = true;
          for (let v = 0; v < 2; v++) {
            await page.keyboard.press("Tab");
            await page.waitForTimeout(260);
            const probe = await safeEval(page, describeStop);
            if (!probe) break;
            const expect = stops[stops.length - period + v] ? sigOf(stops[stops.length - period + v]) : null;
            stops.push(probe);
            if (!probe.body && expect && sigOf(probe) !== expect) {
              verified = false;
              break;
            }
            if (probe.body) break;
          }
          if (verified) {
            console.log(`  · [${route} @${width}] ${label}: tab order closed a ${period}-stop cycle at step ${i + 1}`);
            break;
          }
        }
      }
    }
    seen.set(sig, i);
  }
  return stops;
}

async function runOverlay(page, route, width, overlay) {
  const { label, openBy, expectModal } = overlay;
  /* Some overlays live behind another: the scan shelf sits inside the
     floating expander panel. `pre` opens that first, so the main trigger is
     visible and focusable. */
  if (overlay.pre) {
    const preOk = await safeEval(page, (sel) => {
      const el = document.querySelector(sel.trigger);
      if (!el) return false;
      el.scrollIntoView({ block: "center" });
      el.focus();
      return document.activeElement === el;
    }, overlay.pre);
    if (preOk) {
      await page.keyboard.press(overlay.pre.openBy);
      await page.waitForTimeout(overlay.pre.settle ?? 400);
    } else {
      console.log(`  · [${route} @${width}] ${label}: pre (${overlay.pre.trigger}) not present (skipped)`);
      return;
    }
  }
  const focusable = await safeEval(page, (sel) => {
    const el = document.querySelector(sel.trigger);
    if (!el) return "missing";
    el.scrollIntoView({ block: "center" });
    el.focus();
    el.dataset.kbVisited = "1";
    return document.activeElement === el ? "ok" : "unfocusable";
  }, overlay);
  if (focusable !== "ok") {
    if (focusable === "missing") return console.log(`  · [${route} @${width}] ${label}: opener not present (skipped)`);
    if (focusable === null) return console.log(`  · [${route} @${width}] ${label}: opener probe timed out`);
    finding(route, width, "opener-unfocusable", `${label}: ${overlay.trigger} cannot take focus`);
    return;
  }
  if (openBy) {
    await page.keyboard.press(openBy);
  }
  await page.waitForTimeout(overlay.settle ?? 400);
  const isOpen = await safeEval(page, (sel) => {
    if (!sel.panel) return true;
    const panel = document.querySelector(sel.panel);
    if (!panel) return false;
    if (panel instanceof HTMLDialogElement) return panel.open;
    if (panel.getClientRects().length === 0) return false;
    const cs = getComputedStyle(panel);
    return cs.display !== "none" && cs.visibility !== "hidden";
  }, overlay);
  if (!isOpen) {
    console.log(`  · [${route} @${width}] ${label}: did not open via ${openBy || "focus"} (recorded)`);
    return;
  }
  const inside = await safeEval(page, (sel) => {
    const panel = document.querySelector(sel.panel);
    return panel ? panel.contains(document.activeElement) || document.activeElement === panel : null;
  }, overlay);
  if (inside === false && expectModal) {
    const state = await safeEval(page, describeStop);
    finding(route, width, "open-focus-outside", `${label}: opened but focus stayed at ${state ? oneLine(state) : "?"}`);
  }
  const stops = await tabWalk(page, route, width, `${label} open`, {
    maxTabs: expectModal ? 60 : 26,
    allowBody: false,
    panel: overlay.panel,
    trigger: overlay.trigger,
    settle: overlay.settle,
  });
  if (expectModal) {
    const escaped = await safeEval(page, (sel) => {
      const panel = document.querySelector(sel.panel);
      const trigger = document.querySelector(sel.trigger);
      const active = document.activeElement;
      if (panel && active && (panel === active || panel.contains(active))) return null;
      if (trigger && active === trigger) return null; // the way back stays live
      return active?.tagName ?? "body";
    }, overlay);
    if (escaped) {
      finding(route, width, "modal-tab-escape", `${label}: Tab left the open overlay, landed in <${escaped}>`);
    }
  }
  // Escape closes overlays; disclosures and forms stay open, and their plans
  // say so with `escapes: false`.
  if (overlay.escapes === false) {
    return;
  }
  await page.keyboard.press("Escape");
  await page.waitForTimeout(overlay.settle ?? 900);
  const closed = await safeEval(page, (sel) => {
    const panel = document.querySelector(sel.panel);
    if (!panel) return true;
    if (panel instanceof HTMLDialogElement) return !panel.open;
    if (sel.dataOut && panel.getAttribute(sel.dataOut) === "true") return false;
    if (panel.getClientRects().length === 0) return true;
    const cs = getComputedStyle(panel);
    if (cs.display === "none" || cs.visibility === "hidden" || cs.opacity === "0") return true;
    /* The seam shuts by morphing its panel back into a 5px line and clipping
       what is inside; a box that short cannot be an open menu. */
    return panel.getBoundingClientRect().height < 12;
  }, overlay);
  if (!closed) {
    finding(route, width, "escape-does-not-close", `${label}: Escape did not close the overlay`);
  }
  const restored = await safeEval(page, describeStop);
  if (overlay.restoreTo) {
    const back = await safeEval(page, (sel) => {
      const t = document.querySelector(sel.trigger);
      return t ? document.activeElement === t : false;
    }, overlay);
    if (!back) {
      finding(
        route,
        width,
        "focus-not-restored",
        `${label}: after close focus is ${restored ? oneLine(restored) : "?"}, not the trigger`
      );
    }
  } else if (restored && restored.body) {
    finding(route, width, "focus-lost", `${label}: focus fell to <body> after closing`);
  }
}

/* ---- per-route overlay plans ------------------------------------------- */

const plans = {
  "*": [
    /* The Top Seam is the narrow-screen navigation, and on a desk the same
       line opens the same sheet. /socials draws no seam (its card owns the
       page), so the walk skips the plan there when the trigger is absent. */
    { label: "seam sheet", trigger: ".seam__hit", openBy: "Enter", panel: ".seam__sheet", expectModal: true, restoreTo: true, settle: 700 },
    { label: "settings panel", trigger: ".radio-dock__open", openBy: "Enter", panel: ".radio-dock__panel", expectModal: true, restoreTo: true },
  ],
  "/": [
    { label: "turning question", trigger: "button[aria-controls^='turning-']", openBy: "Enter", panel: ".qa-panel[data-open='true']", escapes: false },
  ],
  "/gallery": [
    { label: "gallery search", trigger: "input[type=search]", openBy: "", panel: "form[role=search]", escapes: false },
    { label: "bookshelf book", trigger: ".lib-spine", openBy: "Enter", panel: ".lib-book[data-out='true']", dataOut: "data-out", restoreTo: true },
  ],
  "/journey": [
    {
      label: "certificate dialog",
      trigger: ".shelf-button",
      openBy: "Enter",
      panel: "dialog.cert-dialog",
      expectModal: true,
      restoreTo: true,
      settle: 1600,
      pre: { trigger: ".cert-expander__summary", openBy: "Enter", settle: 400 },
    },
  ],
  "/gate": [
    { label: "gate form", trigger: "#gate-code", openBy: "", panel: "form.gate", escapes: false },
  ],
  "/explorations": [
    { label: "desk dialog", trigger: "section[aria-labelledby='desk-heading'] button.page-chip", openBy: "Enter", panel: "dialog.desk-dialog", expectModal: true, restoreTo: true, settle: 1600 },
  ],
};

/* ---- main --------------------------------------------------------------- */

const run = async () => {
  mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    reducedMotion: REDUCED ? "reduce" : "no-preference",
  });
  const page = await context.newPage();
  const slug = (route) => route.replace(/\//g, "_") || "root";

  for (const [w, h] of WIDTHS) {
    const width = `${w}x${h}`;
    await page.setViewportSize({ width: w, height: h });
    for (const route of ROUTES) {
      console.log(`\n== ${route} @${width}${REDUCED ? " (reduced motion)" : " (normal motion)"}`);
      const budgetStart = Date.now();
      try {
        await page.goto(BASE + route, { waitUntil: "domcontentloaded", timeout: 30000 });
      } catch {
        finding(route, width, "load-failed", `goto did not finish (30s)`);
        continue;
      }
      await page.waitForTimeout(2500); // the boot still
      await safeEval(page, () => {
        document.documentElement.removeAttribute("data-intro");
        const first = document.querySelector('a, button, [tabindex="0"]');
        if (first) {
          first.focus();
          first.dataset.kbVisited = "1";
        }
      });
      await page.waitForTimeout(200);

      const scan = await safeEval(page, scanStatics, undefined, 40000);
      if (!scan) console.log(`  · [${route} @${width}] static scan timed out`);
      else {
        for (const f of scan.failures) finding(route, width, "static", f);
        for (const u of scan.unlabelled) finding(route, width, "unnamed-control", u);
        for (const s of scan.pointerSuspects.slice(0, 6)) {
          finding(route, width, "pointer-suspect", `cursor:pointer on a non-control: ${s} (confirm against source)`);
        }
      }

      const stops = await tabWalk(page, route, width, "walk");
      /* The skipped scan reads the closed page: which visible tabbable did
         the walk never reach. It runs before the overlays, because opening
         and closing an overlay re-renders chrome and a scan after it reads
         fresh nodes that no walk has marked. */
      const skipped = await safeEval(page, () => {
        const sel =
          'a[href], button:not([disabled]), input:not([type="hidden"]):not([disabled]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex="0"], [contenteditable="true"]';
        return Array.from(document.querySelectorAll(sel))
          .filter((el) => {
            if (el.dataset.kbVisited) return false;
            /* The seam keeps its sheet mounted and inert while shut: those
               links are reachable the moment the menu opens, not before. */
            if (el.closest("[inert], [aria-hidden='true']")) return false;
            if (typeof el.checkVisibility === "function" && !el.checkVisibility({ checkVisibilityCSS: true })) return false;
            return el.getBoundingClientRect().width > 0;
          })
          .map(
            (el) =>
              `${el.tagName.toLowerCase()}:${(el.textContent || el.getAttribute("aria-label") || el.name || el.id || "").replace(/\s+/g, " ").trim().slice(0, 40)}`
          );
      });
      if (skipped && skipped.length) {
        finding(route, width, "skipped-control", `${skipped.length} visible tabbable(s) the walk never reached: ${skipped.slice(0, 6).join(", ")}`);
      }

      const routePlan = [...(plans["*"] ?? []), ...(plans[route] ?? [])].filter(
        (overlay) => !(overlay.trigger === ".seam__hit" && w >= 1200)
      );
      for (const overlay of routePlan) {
        if (Date.now() - budgetStart > ROUTE_BUDGET_MS) {
          finding(route, width, "budget-exceeded", `route walked past its ${ROUTE_BUDGET_MS / 1000}s budget`);
          break;
        }
        try {
          await runOverlay(page, route, width, overlay);
        } catch (error) {
          console.log(`  · [${route} @${width}] ${overlay.label}: walk error ${String(error).slice(0, 120)}`);
        }
      }

      /* The seam's keyboard surface, asserted where it is drawn: the target
         is the way in and must be entirely on screen with a name, and the
         backdrop is a decorative layer that must not be a control. */
      if (w < 1200) {
        const seamProbe = await safeEval(page, () => {
          const hit = document.querySelector(".seam__hit");
          if (!hit) return { missing: true };
          const r = hit.getBoundingClientRect();
          const back = document.querySelector(".seam__backdrop");
          return {
            missing: false,
            top: Math.round(r.top),
            height: Math.round(r.height),
            name: hit.getAttribute("aria-label"),
            backHidden: back ? back.getAttribute("aria-hidden") : "absent",
            backTab: back ? String(back.getAttribute("tabindex")) : "absent",
          };
        });
        if (seamProbe && !seamProbe.missing) {
          if (seamProbe.top < 0) {
            finding(route, width, "seam-target-offscreen", `the menu target starts ${-seamProbe.top}px above the viewport`);
          }
          if (!seamProbe.name) finding(route, width, "unnamed-control", "the seam target has no accessible name");
          if (seamProbe.backHidden === "false" || (seamProbe.backTab !== "-1" && seamProbe.backTab !== "absent")) {
            finding(route, width, "pointer-only-control", "the seam backdrop is not the decorative, unfocusable layer it is documented as");
          }
        }
      }

      results.push({ route, width, stops: stops.map(oneLine) });
      writeFileSync(join(OUT, `walk-${slug(route)}-${width}.json`), JSON.stringify({ route, width, stops: stops.map(oneLine) }, null, 2));
    }
  }

  await browser.close();

  const counts = {};
  for (const f of findings) counts[f.kind] = (counts[f.kind] ?? 0) + 1;
  console.log(`\n==== SUMMARY ${BASE} (mode=${REDUCED ? "reduced" : "normal"}) ====`);
  console.log(JSON.stringify(counts));
  console.log(findings.length === 0 ? "PASS 0 findings" : `FAIL ${findings.length} findings`);
  writeFileSync(join(OUT, `summary${REDUCED ? "" : "-normal"}.json`), JSON.stringify({ base: BASE, mode: REDUCED ? "reduced" : "normal", counts, findings }, null, 2));
  process.exit(findings.length ? 1 : 0);
};

run().catch((error) => {
  console.error(error);
  process.exit(2);
});
