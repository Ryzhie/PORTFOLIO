/**
 * Renders the 1200x630 share card for a given tagline.
 *
 *   node scripts/og/render.mjs "The second run is the one I believe." out.png
 *
 * The card is the site's own: the signature mark from public/ryzhe-mark.svg,
 * Bricolage Grotesque and JetBrains Mono from public/fonts, the same rule and
 * baselines as src/app/opengraph-image.png. It captures at 2x and downsamples
 * to 1200x630, which is how the committed card was made.
 */
import { chromium } from "playwright";
import { readFile, writeFile, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../..");

const [tagline, outArg] = process.argv.slice(2);
if (!tagline) {
  console.error('usage: node scripts/og/render.mjs "<tagline>" [out.png]');
  process.exit(1);
}
const out = path.resolve(outArg ?? path.join(root, "og-card.png"));

const escape = (s) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const mark = (await readFile(path.join(root, "public/ryzhe-mark.svg"), "utf8"))
  .replace(/^<\?xml[^>]*\?>\s*/, "")
  .replace(/<!--[\s\S]*?-->\s*/, "")
  .replace(/\swidth="[^"]*"/, "")
  .replace(/\sheight="[^"]*"/, "")
  .replace("<svg ", '<svg width="536" ')
  .trim();

// The card is written to a temp directory, so the template's relative font
// paths are rewritten to absolute file URLs before it is loaded.
const fontsUrl = pathToFileURL(path.join(root, "public/fonts")).href + "/";

const template = await readFile(path.join(here, "card.html"), "utf8");
const html = template
  .replaceAll("../../public/fonts/", fontsUrl)
  .replace("{{MARK}}", () => mark)
  .replace("{{TAGLINE}}", () => escape(tagline));

const dir = await mkdtemp(path.join(tmpdir(), "og-card-"));
const pagePath = path.join(dir, "card.html");
await writeFile(pagePath, html);

const browser = await chromium.launch();
try {
  const page = await browser.newPage({
    viewport: { width: 1200, height: 630 },
    deviceScaleFactor: 2,
  });
  await page.goto(pathToFileURL(pagePath).href);
  await page.evaluate(() => document.fonts.ready);

  const missing = await page.evaluate(() =>
    [...document.fonts].filter((f) => f.status !== "loaded").map((f) => f.family),
  );
  if (missing.length) {
    throw new Error(`fonts did not load: ${missing.join(", ")}`);
  }

  await page.waitForTimeout(300);
  const shot = await page.screenshot({ type: "png" });

  // Downsample the 2x capture in the browser, so the script needs no image
  // library beyond the one playwright already brings.
  const down = await browser.newPage();
  const png = await down.evaluate(async (src) => {
    const img = new Image();
    img.src = src;
    await img.decode();
    const canvas = document.createElement("canvas");
    canvas.width = 1200;
    canvas.height = 630;
    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, 1200, 630);
    return canvas.toDataURL("image/png").split(",")[1];
  }, "data:image/png;base64," + shot.toString("base64"));
  await writeFile(out, Buffer.from(png, "base64"));
} finally {
  await browser.close();
  await rm(dir, { recursive: true, force: true });
}

console.log(out);
