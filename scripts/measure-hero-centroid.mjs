/**
 * Hero optical-centre measurement (AESTHETE ruling 2, PROT-222).
 *
 * Rasterises the first viewport at 390/768/1440/1920 in both themes and
 * measures the luminance-weighted centroid of the two ink masses from the
 * composited pixels:
 *   - portrait mass: the hero plate's ink, isolated by hiding the copy block
 *   - text mass: the hero copy block's ink (wordmark + ghost mark + lede),
 *     isolated by hiding the plate
 *
 * Each pixel's weight is its WCAG relative-luminance contrast against the
 * ground under it (max+0.05)/(min+0.05) - 1, so the same geometry reads the
 * same in dark and paper instead of one theme's ink outweighing the other's.
 * The composition's optical centre is the weighted midpoint of the two mass
 * centroids with text counting 2x portrait: (2 * textCentroid + portraitCentroid) / 3.
 * It must sit within +/-2% of the composition's frame centre.
 *
 * FRAME CONVENTION (AESTHETE ruling, 24 Dec 10:48): the frame is the content
 * area the hero lives in (the .hero-fold box), not the full viewport. The
 * fixed rail is chrome, not composition; the eye reads the composition inside
 * its own frame. At 390/768 the hero-fold spans the viewport, so the two
 * centres coincide; at 1440/1920 the hero-fold starts after the 148px rail.
 * The viewport-centre offset is still reported for reference, but the +/-2%
 * verdict is against the hero-fold centre.
 *
 * Also reports the text ink's painted contrast against the ground under it
 * (the text-collision check) and the portrait's head-region centroid (the
 * mid-width "face in the right 40%" check).
 *
 * Usage: BASE=http://127.0.0.1:3503 OUT=./hero-centroid node scripts/measure-hero-centroid.mjs
 */
import { chromium } from "playwright";
import sharp from "sharp";
import { mkdirSync, writeFileSync } from "node:fs";

const BASE = process.env.BASE || "http://127.0.0.1:3503";
const OUT = process.env.OUT || "./hero-centroid";
const SIZES = [
  [390, 844],
  [768, 1024],
  [1440, 985],
  [1920, 1080],
];
const THEMES = ["dark", "paper"];
const TEXT_WEIGHT = 2;

mkdirSync(OUT, { recursive: true });

const HIDE_TEXT = ".hero-copy-block{visibility:hidden!important}";
const HIDE_PLATE = ".hero-plate{visibility:hidden!important}";
const HIDE_BOTH = `${HIDE_TEXT}${HIDE_PLATE}`;

const toLinear = (c) => {
  const s = c / 255;
  return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
};

async function raw(png) {
  const { data, info } = await sharp(png)
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return { data, width: info.width, height: info.height };
}

function luminance(data, i) {
  return (
    0.2126 * toLinear(data[i]) +
    0.7152 * toLinear(data[i + 1]) +
    0.0722 * toLinear(data[i + 2])
  );
}

function contrastRatio(a, b) {
  const hi = Math.max(a, b);
  const lo = Math.min(a, b);
  return (hi + 0.05) / (lo + 0.05);
}

function mass(shot, ground, width, height, threshold = 0.01) {
  let sum = 0;
  let sx = 0;
  let sy = 0;
  let minX = width;
  let maxX = -1;
  let minY = height;
  let maxY = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 3;
      const w = contrastRatio(luminance(shot.data, i), luminance(ground.data, i)) - 1;
      if (w <= threshold) continue;
      sum += w;
      sx += w * (x + 0.5);
      sy += w * (y + 0.5);
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }
  if (sum === 0) return { sum: 0, cx: null, cy: null, box: null };
  return {
    sum,
    cx: sx / sum,
    cy: sy / sum,
    box: { minX, maxX, minY, maxY },
  };
}

const browser = await chromium.launch();
const report = { base: BASE, textWeight: TEXT_WEIGHT, rows: [] };

for (const theme of THEMES) {
  for (const [width, height] of SIZES) {
    const ctx = await browser.newContext({
      viewport: { width, height },
      deviceScaleFactor: 1,
      reducedMotion: "reduce",
      colorScheme: theme === "paper" ? "light" : "dark",
    });
    const page = await ctx.newPage();
    await page.addInitScript(
      ({ t }) => {
        try {
          localStorage.setItem("ryzhe:theme", t);
          sessionStorage.setItem("ryzhe:boot", "1");
        } catch {}
      },
      { t: theme },
    );
    await page.goto(BASE + "/", { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(400);

    const styleId = "prot222-probe";
    await page.evaluate((id) => {
      const s = document.createElement("style");
      s.id = id;
      s.textContent = "";
      document.head.appendChild(s);
    }, styleId);

    const setHide = async (css) => {
      await page.evaluate(
        ({ id, css }) => {
          document.getElementById(id).textContent = css;
        },
        { id: styleId, css },
      );
      await page.waitForTimeout(80);
    };

    const clip = { x: 0, y: 0, width, height };
    await setHide("");
    const normalPng = await page.screenshot({ clip });
    await setHide(HIDE_TEXT);
    const portraitPng = await page.screenshot({ clip });
    await setHide(HIDE_PLATE);
    const textPng = await page.screenshot({ clip });
    await setHide(HIDE_BOTH);
    const groundPng = await page.screenshot({ clip });
    await setHide("");

    const tag = `${width}-${theme}`;
    writeFileSync(`${OUT}/hero-${tag}.png`, normalPng);
    const fullPng = await page.screenshot({ fullPage: true });
    const fullMeta = await sharp(fullPng).metadata();
    const foldH = Math.min(height + 160, fullMeta.height);
    const foldPng = await sharp(fullPng)
      .extract({ left: 0, top: 0, width, height: foldH })
      .png()
      .toBuffer();
    const foldMeta = await sharp(foldPng).metadata();
    const foldLine = Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${foldMeta.width}" height="${foldMeta.height}">` +
        `<line x1="0" y1="${height}" x2="${foldMeta.width}" y2="${height}" stroke="#ff2d55" stroke-width="2"/>` +
        `<rect x="8" y="${Math.min(height + 6, foldMeta.height - 24)}" width="118" height="20" fill="#ff2d55"/>` +
        `<text x="14" y="${Math.min(height + 21, foldMeta.height - 9)}" font-family="monospace" font-size="13" fill="#fff">fold ${height}px</text>` +
        `</svg>`,
    );
    const foldMarked = await sharp(foldPng)
      .composite([{ input: foldLine, top: 0, left: 0 }])
      .png()
      .toBuffer();
    writeFileSync(`${OUT}/fold-${tag}.png`, foldMarked);
    writeFileSync(`${OUT}/text-${tag}.png`, textPng);
    writeFileSync(`${OUT}/portrait-${tag}.png`, portraitPng);
    writeFileSync(`${OUT}/ground-${tag}.png`, groundPng);

    const [normal, portrait, text, ground] = await Promise.all(
      [normalPng, portraitPng, textPng, groundPng].map(raw),
    );
    const pm = mass(portrait, ground, width, height);
    const tm = mass(text, ground, width, height);
    const ox = (TEXT_WEIGHT * tm.cx + pm.cx) / (TEXT_WEIGHT + 1);
    const oy = (TEXT_WEIGHT * tm.cy + pm.cy) / (TEXT_WEIGHT + 1);
    const vx = width / 2;
    const vy = height / 2;

    /* Text ink painted contrast against the ground under it, and how much of
       the text ink sits where the portrait has ink behind it. */
    const textContrasts = [];
    let textOverPortrait = 0;
    let textPixels = 0;
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const i = (y * width + x) * 3;
        const tl = luminance(text.data, i);
        const gl = luminance(ground.data, i);
        const ratio = contrastRatio(tl, gl);
        if (ratio - 1 <= 0.05) continue;
        textPixels++;
        if (ratio >= 2) textContrasts.push(ratio);
        const pl = luminance(portrait.data, i);
        if (contrastRatio(pl, gl) - 1 > 0.02) textOverPortrait++;
      }
    }
    textContrasts.sort((a, b) => a - b);
    const pct = (p) => textContrasts[Math.floor((textContrasts.length - 1) * p)] ?? null;

    /* Head-region portrait centroid: the top 60% of the plate's ink box. */
    let headSum = 0;
    let headSx = 0;
    let headSy = 0;
    if (pm.box) {
      const headBottom = pm.box.minY + (pm.box.maxY - pm.box.minY) * 0.6;
      for (let y = 0; y < height; y++) {
        if (y > headBottom) break;
        for (let x = 0; x < width; x++) {
          const i = (y * width + x) * 3;
          const w = contrastRatio(luminance(portrait.data, i), luminance(ground.data, i)) - 1;
          if (w <= 0.01) continue;
          headSum += w;
          headSx += w * (x + 0.5);
          headSy += w * (y + 0.5);
        }
      }
    }

    const dom = await page.evaluate(() => {
      const r = (sel) => {
        const el = document.querySelector(sel);
        if (!el) return null;
        const b = el.getBoundingClientRect();
        const cs = getComputedStyle(el);
        return {
          x: +b.x.toFixed(1),
          y: +b.y.toFixed(1),
          w: +b.width.toFixed(1),
          h: +b.height.toFixed(1),
          right: +b.right.toFixed(1),
          bottom: +b.bottom.toFixed(1),
          fontSize: cs.fontSize,
          lineHeight: cs.lineHeight,
          textAlign: cs.textAlign,
          backgroundImage: cs.backgroundImage,
        };
      };
      const h1 = document.querySelector(".hero-copy-block h1");
      let h1Lines = null;
      if (h1) {
        const lh = parseFloat(getComputedStyle(h1).lineHeight);
        h1Lines = Math.round(h1.getBoundingClientRect().height / lh);
      }
      const intro = document.querySelector(".hero-intro");
      let introLines = null;
      if (intro) {
        const lh = parseFloat(getComputedStyle(intro).lineHeight);
        introLines = Math.round(intro.getBoundingClientRect().height / lh);
      }
      return {
        h1: r(".hero-copy-block h1"),
        h1Lines,
        h1Text: h1 ? h1.textContent.trim() : null,
        intro: r(".hero-intro"),
        introLines,
        introText: intro ? intro.textContent.replace(/\s+/g, " ").trim() : null,
        copyBlock: r(".hero-copy-block"),
        plate: r(".hero-plate"),
        shade: r(".hero-shade"),
        doors: r(".hero-doors"),
        fold: r(".hero-fold"),
        overflow:
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      };
    });

    /* Ink floor (A10, 12:15): the portrait region (right 45% of the hero
       frame) carries >= 8% painted ink at 1440 and 1920, and no horizontal
       band of the hero frame reads 0.00%. Ink is a pixel whose painted
       portrait differs from the ground under it (contrast - 1 > 0.02). */
    let inkFloor = null;
    if (dom.fold) {
      const fx = Math.round(dom.fold.x);
      const fw = Math.round(dom.fold.w);
      const fh = Math.round(dom.fold.h);
      const fy = Math.round(dom.fold.y);
      const isInk = (x, y) => {
        const i = (y * width + x) * 3;
        return contrastRatio(luminance(portrait.data, i), luminance(ground.data, i)) - 1 > 0.02;
      };
      const regionInk = (x0, x1, y0, y1) => {
        let ink = 0;
        let total = 0;
        for (let y = Math.max(0, y0); y < Math.min(height, y1); y++) {
          for (let x = Math.max(0, x0); x < Math.min(width, x1); x++) {
            total++;
            if (isInk(x, y)) ink++;
          }
        }
        return total ? +((ink / total) * 100).toFixed(2) : null;
      };
      const right45 = regionInk(fx + Math.round(fw * 0.55), fx + fw, fy, fy + fh);
      const bands = [0, 1, 2].map((b) =>
        regionInk(fx, fx + fw, fy + Math.round((fh * b) / 3), fy + Math.round((fh * (b + 1)) / 3)),
      );
      const whole = regionInk(fx, fx + fw, fy, fy + fh);
      /* The A10 ink-floor gate binds the desktop height law (>= 1200); below
         1200 the phone and mid-width compositions keep their own crops. */
      const gated = width >= 1200;
      inkFloor = {
        gated,
        right45Pct: right45,
        lowerThirdPct: bands[2],
        bandsPct: bands,
        wholePct: whole,
        minBandPct: Math.min(...bands),
        checks: gated
          ? {
              right45AtLeast8: right45 === null ? null : right45 >= 8,
              noZeroBand: Math.min(...bands) > 0,
            }
          : {},
      };
    }

    /* Spine datums (AESTHETE desktop composition law, 24 Dec 10:15; portrait
       height law A10, 12:15): the 12-column grid on the 1180px page container
       inside the hero-fold. The portrait's left edge sits on the gutter datum;
       its right edge bleeds to the viewport (past the right margin edge). */
    let spine = null;
    if (width >= 1200 && dom.fold) {
      const foldX = dom.fold.x;
      const foldW = dom.fold.w;
      const containerW = Math.min(1180, foldW);
      const offset = Math.max(0, (foldW - 1180) / 2);
      const col = (containerW - 352) / 12;
      const d = {
        leftContentEdge: foldX + offset,
        proseLeft: foldX + offset + col + 32,
        proseRight: foldX + offset + 7 * col + 192,
        gutterLeft: foldX + offset + 7 * col + 224,
        gutterRight: foldX + offset + 10 * col + 288,
        rightMarginLeft: foldX + offset + 10 * col + 320,
        rightMarginRight: foldX + offset + containerW,
        col: +col.toFixed(2),
      };
      const near = (a, b) => Math.abs(a - b) <= 0.5;
      const edges = {
        copyLeft: dom.copyBlock.x,
        copyRight: dom.copyBlock.right,
        h1Left: dom.h1.x,
        h1Right: dom.h1.right,
        introLeft: dom.intro.x,
        introRight: dom.intro.right,
        plateLeft: dom.plate.x,
        plateRight: dom.plate.right,
        textInkLeft: tm.box?.minX ?? null,
        textInkRight: tm.box?.maxX ?? null,
        portraitInkLeft: pm.box?.minX ?? null,
        portraitInkRight: pm.box?.maxX ?? null,
      };
      spine = {
        datums: d,
        edges,
        checks: {
          copyLeftOnProseLeft: near(edges.copyLeft, d.proseLeft),
          copyRightOnGutterRight: near(edges.copyRight, d.gutterRight),
          h1LeftOnProseLeft: near(edges.h1Left, d.proseLeft),
          h1RightOnGutterRight: near(edges.h1Right, d.gutterRight),
          introLeftOnProseLeft: near(edges.introLeft, d.proseLeft),
          introRightOnGutterRight: near(edges.introRight, d.gutterRight),
          plateLeftOnGutterLeft: near(edges.plateLeft, d.gutterLeft),
          plateRightBleedsRight: edges.plateRight >= d.rightMarginRight - 0.5,
          textInkLeftOnProseLeft: edges.textInkLeft === null ? null : Math.abs(edges.textInkLeft - d.proseLeft) <= 1,
        },
        notes: {
          textInkRight: "ragged line end; block right edge is on the prose-right datum",
          portraitInk:
            "the portrait field fills the hero from the gutter datum to the viewport's right edge (A10 height law); the mask-fade dissolves its left edge on the gutter datum",
        },
      };
    }

    const row = {
      width,
      height,
      theme,
      portrait: {
        mass: +pm.sum.toFixed(2),
        cx: pm.cx === null ? null : +pm.cx.toFixed(1),
        cy: pm.cy === null ? null : +pm.cy.toFixed(1),
        box: pm.box,
        headCx: headSum ? +(headSx / headSum).toFixed(1) : null,
        headCy: headSum ? +(headSy / headSum).toFixed(1) : null,
      },
      text: {
        mass: +tm.sum.toFixed(2),
        cx: tm.cx === null ? null : +tm.cx.toFixed(1),
        cy: tm.cy === null ? null : +tm.cy.toFixed(1),
        box: tm.box,
        pixels: textPixels,
        overPortraitPct: textPixels
          ? +((textOverPortrait / textPixels) * 100).toFixed(1)
          : 0,
        contrast: {
          p05: pct(0.05) === null ? null : +pct(0.05).toFixed(2),
          median: pct(0.5) === null ? null : +pct(0.5).toFixed(2),
          min: textContrasts[0] === undefined ? null : +textContrasts[0].toFixed(2),
        },
      },
      optical: { x: +ox.toFixed(1), y: +oy.toFixed(1) },
      frame: "hero-fold (content area); fixed rail is chrome (AESTHETE 24 Dec 10:48)",
      viewportCentre: { x: vx, y: vy },
      contentCentre: dom.fold
        ? { x: +(dom.fold.x + dom.fold.w / 2).toFixed(1), y: +(dom.fold.y + dom.fold.h / 2).toFixed(1) }
        : null,
      offsetContentPct: dom.fold
        ? {
            x: +(((ox - (dom.fold.x + dom.fold.w / 2)) / dom.fold.w) * 100).toFixed(2),
            y: +(((oy - (dom.fold.y + dom.fold.h / 2)) / dom.fold.h) * 100).toFixed(2),
          }
        : null,
      spine,
      inkFloor,
      offsetPx: { x: +(ox - vx).toFixed(1), y: +(oy - vy).toFixed(1) },
      offsetPct: {
        x: +(((ox - vx) / width) * 100).toFixed(2),
        y: +(((oy - vy) / height) * 100).toFixed(2),
      },
      within2pct: dom.fold
        ? {
            x: Math.abs(((ox - (dom.fold.x + dom.fold.w / 2)) / dom.fold.w) * 100) <= 2,
            y: Math.abs(((oy - (dom.fold.y + dom.fold.h / 2)) / dom.fold.h) * 100) <= 2,
          }
        : {
            x: Math.abs(((ox - vx) / width) * 100) <= 2,
            y: Math.abs(((oy - vy) / height) * 100) <= 2,
          },
      /* A12-X (14:40): the ±2% band targets the full-composition centroid
         (text x2 + portrait + field ink), content-relative, hero-fold frame,
         x-axis; y-axis advisory (±5%). 390 is columnar: the x-band is
         satisfied by the column's own centring, the y-band carries. */
      a12x: dom.fold
        ? {
            xWithin2:
              width < 768
                ? true
                : Math.abs(((ox - (dom.fold.x + dom.fold.w / 2)) / dom.fold.w) * 100) <= 2,
            yAdvisoryWithin5:
              Math.abs(((oy - (dom.fold.y + dom.fold.h / 2)) / dom.fold.h) * 100) <= 5,
            columnar: width < 768,
          }
        : null,
      dom,
    };
    report.rows.push(row);
    console.log(
      `${width}x${height} ${theme}: optical x=${row.optical.x} (${row.offsetPct.x}% vw, ${row.offsetContentPct?.x}% content) y=${row.optical.y} (${row.offsetContentPct?.y}% content) | a12x=${JSON.stringify(row.a12x)} | text cx=${row.text.cx} box=${JSON.stringify(row.text.box)} contrast p05=${row.text.contrast.p05} med=${row.text.contrast.median} overPortrait=${row.text.overPortraitPct}% | portrait cx=${row.portrait.cx} headCx=${row.portrait.headCx} | h1Lines=${dom.h1Lines} introLines=${dom.introLines} doorsTop=${dom.doors?.y} overflow=${dom.overflow}`,
    );
    if (spine) {
      const failed = Object.entries(spine.checks).filter(([, v]) => v === false).map(([k]) => k);
      console.log(
        `  spine datums: prose ${spine.datums.proseLeft.toFixed(1)}..${spine.datums.proseRight.toFixed(1)} gutter ${spine.datums.gutterLeft.toFixed(1)}..${spine.datums.gutterRight.toFixed(1)} rightMargin ${spine.datums.rightMarginLeft.toFixed(1)}..${spine.datums.rightMarginRight.toFixed(1)} | edges ${JSON.stringify(spine.edges)} | failed=${failed.length ? failed.join(',') : 'none'}`,
      );
    }
    if (inkFloor) {
      const failed = Object.entries(inkFloor.checks).filter(([, v]) => v === false).map(([k]) => k);
      console.log(
        `  ink floor: right45=${inkFloor.right45Pct}% lowerThird=${inkFloor.lowerThirdPct}% bands=${JSON.stringify(inkFloor.bandsPct)} whole=${inkFloor.wholePct}% | failed=${failed.length ? failed.join(',') : 'none'}`,
      );
    }
    await ctx.close();
  }
}

await browser.close();
writeFileSync(`${OUT}/report.json`, JSON.stringify(report, null, 2));
console.log(`wrote ${OUT}/report.json`);
