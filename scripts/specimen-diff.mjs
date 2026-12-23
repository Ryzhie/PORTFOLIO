import { chromium } from "playwright";
import { gzipSync } from "node:zlib";
const OLD = "/home/ryzhe/.capy/work/emil-weight-report/fonts-original";
const NEW = "/home/ryzhe/.capy/work/emil-weight/public/fonts";
const faces = [
  ["Anybody", ["anybody-latin.woff2"], 400, "normal"],
  ["Anybody", ["anybody-latin.woff2"], 500, "normal"],
  ["Anybody", ["anybody-latin.woff2"], 700, "normal"],
  ["Bricolage Grotesque", ["bricolage-grotesque-latin.woff2"], 400, "normal"],
  ["Bricolage Grotesque", ["bricolage-grotesque-latin.woff2"], 500, "normal"],
  ["JetBrains Mono", ["jetbrains-mono-latin.woff2"], 400, "normal"],
  ["Fraunces Em", ["fraunces-em.woff2"], 400, "italic"],
];
const text = "RYZHE 15.876 s — bench, kindle, ryoku © × ö é … ‘quote’ “double” aeiou? {code}<->\nsecond line 0123456789 tabular 1.234";
const html = (dir, names) => `<!doctype html><meta charset=utf8><style>
${names.map(([fam, files], i) => `@font-face{font-family:"${fam}";font-weight:300 700;font-style:normal;src:url("file://${dir}/${files[0]}") format("woff2");}`).join("\n")}
@font-face{font-family:"Fraunces Em";font-style:italic;src:url("file://${dir}/fraunces-em.woff2") format("woff2");}
body{margin:0;background:#fff;color:#000} div{white-space:pre-wrap;padding:8px 12px;font-size:20px}
</style>` + faces.map(([fam, , w, st], i) => `<div style="font-family:'${fam}';font-weight:${w};font-style:${st}">${text}</div>`).join("\n");
const b = await chromium.launch();
for (const [tag, dir] of [["old", OLD], ["new", NEW]]) {
  const p = await (await b.newContext({ viewport: { width: 900, height: 800 } })).newPage();
  const page = `/home/ryzhe/.capy/work/emil-weight-report/specimen/${tag}.html`;
  (await import("node:fs")).writeFileSync(page, html(dir, faces.map(f => [f[0], f[1]])));
  await p.goto("file://" + page);
  await p.waitForTimeout(600);
  const loaded = await p.evaluate(() => document.fonts.size);
  await p.screenshot({ path: `specimen/${tag}.png` });
  console.log(tag, "fonts registered:", loaded);
}

