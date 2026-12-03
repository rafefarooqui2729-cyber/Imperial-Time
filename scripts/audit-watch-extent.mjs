import puppeteer from "puppeteer-core";
import sharp from "sharp";
import fs from "node:fs";

const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const OUT = "C:\\Users\\Dell\\AppData\\Local\\Temp\\opencode\\itl-audit";
fs.mkdirSync(OUT, { recursive: true });

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: true,
  args: ["--no-sandbox", "--enable-unsafe-swiftshader", "--use-angle=swiftshader", "--hide-scrollbars"],
});
const page = await browser.newPage();

for (const [w, h] of [[1440, 900], [390, 844], [768, 1024]]) {
  await page.setViewport({ width: w, height: h, deviceScaleFactor: 1 });
  await page.goto("http://localhost:3000", { waitUntil: "networkidle2", timeout: 60000 });
  await page.waitForFunction(() => document.querySelector('[data-hero-3d="ready"]'), { timeout: 25000 }).catch(() => {});
  await new Promise((r) => setTimeout(r, 2200));
  const el = await page.$("[data-hero-canvas]");
  if (!el) {
    console.log(w, "no canvas");
    continue;
  }
  const buf = await el.screenshot({ type: "png" });
  fs.writeFileSync(`${OUT}/canvas-${w}.png`, buf);
  const { data, info } = await sharp(buf).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let minX = info.width, minY = info.height, maxX = -1, maxY = -1, count = 0;
  for (let y = 0; y < info.height; y++) {
    for (let x = 0; x < info.width; x++) {
      const i = (y * info.width + x) * 4;
      const r = data[i], g = data[i + 1], b = data[i + 2];
      const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      // silver watch: bright and fairly neutral
      if (lum > 95 && Math.abs(r - b) < 55) {
        count++;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  const bboxW = maxX - minX + 1, bboxH = maxY - minY + 1;
  console.log(`\n${w}x${h} canvas=${info.width}x${info.height}`);
  console.log(
    JSON.stringify({
      brightPx: count,
      pct: ((count / (info.width * info.height)) * 100).toFixed(1),
      bbox: { x: minX, y: minY, w: bboxW, h: bboxH },
      pctW: ((bboxW / info.width) * 100).toFixed(1),
      pctH: ((bboxH / info.height) * 100).toFixed(1),
      bboxCx: (((minX + maxX) / 2 / info.width) * 100).toFixed(1),
      bboxCy: (((minY + maxY) / 2 / info.height) * 100).toFixed(1),
    }),
  );
}
await browser.close();
