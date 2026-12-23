import { chromium } from "playwright";
import { writeFileSync } from "node:fs";
const OLD = "/home/ryzhe/.capy/work/emil-weight-report/fonts-original";
const NEW = "/home/ryzhe/.capy/work/emil-weight/public/fonts";
const text = "RYZHE 15.876 s — bench, kindle, ryoku © × ö é … ‘quote’ “double” aeiou? {code}<->\nsecond line 0123456789 tabular 1.234";
const faces = [
  ["Anybody", "anybody-latin.woff2", 400, "normal", "normal"],
  ["Anybody", "anybody-latin.woff2", 500, "normal", "normal"],
  ["Anybody", "anybody-latin.woff2", 700, "normal", "normal"],
  ["Bricolage Grotesque", "bricolage-grotesque-latin.woff2", 400, "normal", "normal"],
  ["Bricolage Grotesque", "bricolage-grotesque-latin.woff2", 500, "normal", "normal"],
  ["JetBrains Mono", "jetbrains-mono-latin.woff2", 400, "normal", "normal"],
  ["Fraunces Em", "fraunces-em.woff2", 400, "italic", "italic"],
];
const b = await chromium.launch();
for (const [i, [fam, file, w, style]] of faces.entries()) {
  for (const [tag, dir] of [["old", OLD], ["new", NEW]]) {
    const p = await (await b.newContext({ viewport: { width: 900, height: 220 } })).newPage();
    const page = `/home/ryzhe/.capy/work/emil-weight-report/specimen/one-${i}-${tag}.html`;
    const faceRule = fam === "Fraunces Em"
      ? `@font-face{font-family:"Fraunces Em";font-style:italic;src:url("file://${dir}/${file}") format("woff2");}`
      : `@font-face{font-family:"${fam}";font-weight:300 700;font-style:normal;src:url("file://${dir}/${file}") format("woff2");}`;
    writeFileSync(page, `<!doctype html><meta charset=utf8><style>${faceRule}body{margin:0;background:#fff;color:#000}div{white-space:pre-wrap;padding:8px 12px;font-size:20px;font-family:'${fam}';font-weight:${w};font-style:${style}}</style><div>${text}</div>`);
    await p.goto("file://" + page);
    await p.waitForTimeout(400);
    await p.screenshot({ path: `specimen/one-${i}-${tag}.png` });
    await p.close();
  }
}
await b.close();
