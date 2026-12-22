/**
 * Renders one 1200x630 Open Graph card per public route, each carrying that
 * route's title set in the site's own display face (Anybody) and its page hue.
 *
 *   node scripts/og/routes.mjs
 *
 * Writes public/og/<name>.png. `src/content/site.ts` points each route's
 * metadata at the matching file, so a crawler gets the route's own card rather
 * than one generic image. Re-run after a title or hue changes.
 */
import { chromium } from "playwright";
import { readFile, writeFile, mkdtemp, rm, mkdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../..");
const outDir = path.join(root, "public/og");
await mkdir(outDir, { recursive: true });

// Hue per route, read from the dark theme in src/app/globals.css.
const HUES = {
  home: "#8A7CD8",
  about: "#AB7E4E",
  projects: "#3D92A4",
  explorations: "#689169",
  writing: "#B37877",
  library: "#C9A45E",
  hobbies: "#A97999",
  profile: "#7C889B",
  links: "#7686C6",
};

// The address printed on each card. One const, like `siteConfig.url` on the
// site itself: a change of address is a one-line edit here too.
const HOST = "ryzhe.me";

const ROUTES = [
  { name: "home", title: "RYZHE", hue: HUES.home, copy: "A Kindle with the bootloader unlocked, and the write-up.", where: HOST },
  { name: "about", title: "About", hue: HUES.about, copy: "What RYZHE is, the interests around it, and what is happening now.", where: `${HOST}/about` },
  { name: "explorations", title: "Explorations", hue: HUES.explorations, copy: "Open questions, kept as questions, answered only when the evidence arrives.", where: `${HOST}/explorations` },
  { name: "writing", title: "Writing", hue: HUES.writing, copy: "Essays and short notes on measurement, learning and the systems I keep building.", where: `${HOST}/writing` },
  { name: "library", title: "Library", hue: HUES.library, copy: "Books Rishi has read, each with his review of it.", where: `${HOST}/library` },
  { name: "hobbies", title: "Hobbies", hue: HUES.hobbies, copy: "The half of RYZHE with no mark scheme, each entry labelled with how good it actually is.", where: `${HOST}/hobbies` },
  { name: "projects", title: "Projects", hue: HUES.projects, copy: "Field notes on practical work, each labelled with how far it actually got.", where: `${HOST}/projects` },
  { name: "profile", title: "Profile", hue: HUES.profile, copy: "The formal record: A-Level subjects, GCSE results, work experience and skills.", where: `${HOST}/profile` },
  { name: "links", title: "Links", hue: HUES.links, copy: "Rishi Patel's card: every contact route one tap away.", where: `${HOST}/links` },
  { name: "project-krypt-on", title: "KRYPT//ON", hue: HUES.projects, copy: "KRYPT//ON is the project I'm working on now.", where: "${HOST}/projects/krypt-on" },
  { name: "project-this-archive", title: "This archive", hue: HUES.projects, copy: "The site you're reading — built to hold a record of learning rather than a list of claims.", where: `${HOST}/projects/this-archive` },
  { name: "writing-what-the-timer-measures", title: "What the timer measures", hue: HUES.writing, copy: "A personal best of 15.876 seconds is a real measurement of something narrow.", where: `${HOST}/writing/what-the-timer-measures` },
];

const escape = (s) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const mark = (await readFile(path.join(root, "public/ryzhe-mark.svg"), "utf8"))
  .replace(/^<\?xml[^>]*\?>\s*/, "")
  .replace(/<!--[\s\S]*?-->\s*/, "")
  .replace(/\swidth="[^"]*"/, "")
  .replace(/\sheight="[^"]*"/, "")
  .replace("<svg ", '<svg width="176" ')
  .trim();

const fontsUrl = pathToFileURL(path.join(root, "public/fonts")).href + "/";
const template = await readFile(path.join(here, "route-card.html"), "utf8");

// Long titles step down so they never clip the card.
function titleSize(title) {
  if (title.length <= 12) return 112;
  if (title.length <= 22) return 84;
  if (title.length <= 34) return 66;
  return 54;
}

const browser = await chromium.launch();
try {
  for (const route of ROUTES) {
    const html = template
      .replaceAll("../../public/fonts/", fontsUrl)
      .replace("{{MARK}}", () => mark)
      .replaceAll("{{HUE}}", route.hue)
      .replace("{{TITLE}}", escape(route.title))
      .replace("{{COPY}}", escape(route.copy))
      .replace("{{WHERE}}", escape(route.where))
      .replace(
        "font-size: 104px",
        `font-size: ${titleSize(route.title)}px`,
      );

    const dir = await mkdtemp(path.join(tmpdir(), "og-route-"));
    const pagePath = path.join(dir, "card.html");
    await writeFile(pagePath, html);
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
      if (missing.length) throw new Error(`fonts did not load: ${missing.join(", ")}`);
      await page.waitForTimeout(150);
      const shot = await page.screenshot({ type: "png" });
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
      await writeFile(path.join(outDir, `${route.name}.png`), Buffer.from(png, "base64"));
      await down.close();
      await page.close();
      console.log("wrote", `public/og/${route.name}.png`);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  }
} finally {
  await browser.close();
}