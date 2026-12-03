import puppeteer from "puppeteer-core";
import fs from "node:fs";

const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const BASE = "http://localhost:3000";
const OUT = "C:\\Users\\Dell\\AppData\\Local\\Temp\\opencode\\itl-audit";
fs.mkdirSync(OUT, { recursive: true });

const viewports = [
  [320, 568],
  [375, 812],
  [425, 900],
  [768, 1024],
  [1024, 768],
  [1440, 900],
  [1920, 1080],
];

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: true,
  args: ["--no-sandbox", "--enable-unsafe-swiftshader", "--use-angle=swiftshader", "--hide-scrollbars"],
});

const page = await browser.newPage();
const consoleErrors = [];
page.on("console", (m) => {
  if (m.type() === "error") consoleErrors.push(m.text().slice(0, 200));
});
page.on("pageerror", (e) => consoleErrors.push("pageerror: " + e.message.slice(0, 200)));

for (const [w, h] of viewports) {
  await page.setViewport({ width: w, height: h, deviceScaleFactor: 1 });
  await page.goto(BASE, { waitUntil: "networkidle2", timeout: 60000 });
  const loaderAtStart = await page.evaluate(() => !!document.querySelector('[data-watch-loader="fullscreen"]'));
  await page
    .waitForFunction(() => !document.querySelector('[data-watch-loader="fullscreen"]'), { timeout: 12000 })
    .catch(() => {});
  await page
    .waitForFunction(() => document.querySelector('[data-hero-3d="ready"]'), { timeout: 25000 })
    .catch(() => {});
  await new Promise((r) => setTimeout(r, 900));

  const data = await page.evaluate(() => {
    const box = (el) => {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), b: Math.round(r.bottom) };
    };
    const cs = (el, p) => (el ? getComputedStyle(el).getPropertyValue(p) : null);
    const sections = [...document.querySelectorAll("main > section")].map((s) => ({
      label: s.getAttribute("aria-labelledby") || s.id || s.className.slice(0, 40),
      ...box(s),
      pt: cs(s, "padding-top"),
      pb: cs(s, "padding-bottom"),
    }));
    const hero = document.querySelector("main > section");
    const hero3d = document.querySelector("[data-hero-3d]");
    const poster = hero3d?.querySelector("img");
    const canvas = hero3d?.querySelector("canvas");
    return {
      viewport: { w: innerWidth, h: innerHeight },
      scroll: { w: document.documentElement.scrollWidth, h: document.documentElement.scrollHeight },
      overflowX: document.documentElement.scrollWidth > innerWidth,
      loaderPresent: !!document.querySelector('[data-watch-loader="fullscreen"]'),
      hero: box(hero),
      hero3d: box(hero3d),
      heroMode: hero3d?.getAttribute("data-hero-3d"),
      posterOpacity: poster ? getComputedStyle(poster).opacity : null,
      canvas: box(canvas),
      h1: { ...box(hero?.querySelector("h1")), font: cs(hero?.querySelector("h1"), "font-size") },
      eyebrow: box(hero?.querySelector(".eyebrow")),
      copy: box(hero?.querySelector("p.max-w-\\[20rem\\], p.max-w-\\[22rem\\], p.max-w-md")),
      ctas: [...(hero?.querySelectorAll("a.btn") ?? [])].map((a) => box(a)),
      sections,
      gaps: sections.slice(1).map((s, i) => s.y - sections[i].b),
      bodyBg: getComputedStyle(document.body).backgroundColor,
    };
  });
  data.loaderAtStart = loaderAtStart;
  fs.writeFileSync(`${OUT}/hero-${w}.json`, JSON.stringify(data, null, 2));
  await page.screenshot({ path: `${OUT}/hero-${w}.png` });
  await page.screenshot({ path: `${OUT}/full-${w}.png`, fullPage: true });
  console.log(`\n=== ${w}x${h} ===`);
  console.log(
    JSON.stringify(
      {
        loaderAtStart: data.loaderAtStart,
        loaderPresent: data.loaderPresent,
        hero: data.hero,
        hero3d: data.hero3d,
        mode: data.heroMode,
        posterOpacity: data.posterOpacity,
        h1: data.h1,
        ctas: data.ctas,
        overflowX: data.overflowX,
        scrollW: data.scroll.w,
        gaps: data.gaps,
        sectionBoxes: data.sections.map((s) => `${s.label}:y=${s.y} h=${s.h} pt=${s.pt} pb=${s.pb}`),
      },
      null,
      2,
    ),
  );
}

console.log("\n=== console errors ===");
console.log(consoleErrors.length ? consoleErrors.join("\n") : "none");
await browser.close();
