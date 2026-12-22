// Draws the home page's link picture of each site in sites.json (README.md): its logo, what it does, and real products on a white shelf.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import sharp from "sharp";

const at = (f) => fileURLToPath(new URL(f, import.meta.url));
const REPOS = process.env.REPOS ?? at("../../..");
const W = 1200;
const H = 630;
const FONT_FILES = {
  Archivo: "tcgcompare/src/app/fonts/Archivo-Variable.woff2",
  Geist: "GundamCompare/src/app/fonts/Geist-Variable.woff2",
  Bricolage: "ygocompare/src/app/fonts/BricolageGrotesque-latin.woff2",
  Inter: "ygocompare/src/app/fonts/Inter-latin.woff2",
};
const inline = (file, type) => `data:${type};base64,${readFileSync(join(REPOS, file)).toString("base64")}`;
const FONTS = Object.entries(FONT_FILES)
  .map(([name, file]) => `@font-face { font-family: ${name}; src: url(${inline(file, "font/woff2")}) format("woff2"); font-weight: 100 900; ${name === "Archivo" ? "font-stretch: 62% 125%;" : ""} }`)
  .join("\n");
const JPEG = { quality: 95, chromaSubsampling: "4:4:4" };

/** A studio photo's pale grey ground made the shelf's white: each channel divided by the ground's own value. */
async function whiten(image) {
  const { data, info } = await sharp(image).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const pixel = (x, y) => [0, 1, 2].map((c) => data[(y * info.width + x) * info.channels + c]);
  const corners = [pixel(3, 3), pixel(info.width - 4, 3)];
  const ground = [0, 1, 2].map((c) => Math.min(...corners.map((p) => p[c])) - 2);
  const white = await sharp(image).linear(ground.map((v) => 255 / v), [0, 0, 0]).jpeg(JPEG).toBuffer();
  return sharp(white).trim({ background: "#ffffff", threshold: 16 }).jpeg(JPEG).toBuffer();
}

async function photo({ ref, white }) {
  const saved = readFileSync(at(`photos/${ref}.jpg`));
  const image = white ? await whiten(saved) : saved;
  const { width, height } = await sharp(image).metadata();
  return { src: `data:image/jpeg;base64,${image.toString("base64")}`, ratio: width / height };
}

const html = (s, items) => `<!doctype html><meta charset="utf-8"><style>
${FONTS}
* { box-sizing: border-box; margin: 0 }
body { width: ${W}px; height: ${H}px; overflow: hidden; background: rgb(${s.bg}); color: rgb(${s.ink}); font-family: ${s.font}; -webkit-font-smoothing: antialiased }
.top { display: flex; align-items: center; justify-content: space-between; padding: 36px 56px 0 }
.logo { display: flex; align-items: center; gap: 14px; font-size: 34px; letter-spacing: -.6px }
.logo img { width: 52px; height: 52px; border-radius: 11px }
.logo, h1 { font-family: ${s.display ?? s.font}; font-weight: 800; ${s.stretch ? `font-stretch: ${s.stretch};` : ""} }
.brand { color: rgb(${s.brand}); }
.slogan { font-weight: 600; font-size: 25px; color: rgb(${s.muted}) }
h1 { font-size: ${s.size ?? 68}px; line-height: 1.05; letter-spacing: -1.9px; padding: 23px 56px 0; white-space: nowrap; width: max-content }
p { font-weight: 500; font-size: 28px; letter-spacing: -.2px; color: rgb(${s.muted}); padding: 10px 56px 0; white-space: nowrap; width: max-content }
.shelf { position: absolute; left: 0; right: 0; bottom: 0; background: #fff; color: #111216; border-top: 2px solid rgb(${s.rule}) }
${s.stripe ? `.shelf::before { content: ""; position: absolute; left: 0; right: 0; top: -12px; height: 12px; background: repeating-linear-gradient(-45deg, rgb(${s.brand}) 0 14px, rgb(${s.bg}) 14px 28px) }` : ""}
.item { position: absolute; text-align: center }
.item img { display: block; margin: 0 auto }
.item span { display: block; font-weight: 600; font-size: 21px; line-height: 26px; letter-spacing: -.2px; white-space: nowrap; margin-top: ${s.strip ? 12 : 14}px }
</style>
<div class="top">
  <div class="logo"><img src="${inline(`${s.repo}/src/app/icon.svg`, "image/svg+xml")}"><div><span class="brand">${s.name[0]}</span> ${s.name[1]}</div></div>
  <div class="slogan">Every price. One look.</div>
</div>
<h1>${s.title}</h1><p>${s.line}</p>
<div class="shelf">${items.map((i) => `<div class="item"><img src="${i.src}"><span>${i.label}</span></div>`).join("")}</div>`;

/** Runs in the page: fits the words to the width, then the products to the shelf. */
async function arrange({ ratios, strip, W, H }) {
  await document.fonts.ready;
  for (const [selector, smallest] of [["h1", 44], ["p", 20]]) {
    const line = document.querySelector(selector);
    let size = parseFloat(getComputedStyle(line).fontSize);
    while (line.scrollWidth > W && size > smallest) line.style.fontSize = `${(size -= 1)}px`;
  }
  const shelf = H - Math.round(document.querySelector("p").getBoundingClientRect().bottom) - 31;
  document.querySelector(".shelf").style.height = `${shelf}px`;
  const items = [...document.querySelectorAll(".item")];
  if (strip) {
    const width = W / items.length;
    items.forEach((item, i) => {
      item.style.cssText = `left: ${i * width}px; top: 0; width: ${width}px`;
      item.querySelector("img").style.cssText = `width: ${width}px; height: ${shelf - 86}px; object-fit: cover`;
    });
    return;
  }
  // Each product gets about the same area, stands on one line, and keeps its label clear of the next one.
  const labels = items.map((item) => {
    const label = item.querySelector("span");
    label.style.display = "inline-block";
    const { width } = label.getBoundingClientRect();
    label.style.display = "block";
    return width;
  });
  const [floor, side, gap] = [54, 56, 18];
  const tallest = shelf - floor - 40 - 24;
  const sizes = (area) => ratios.map((ratio) => { const height = Math.min(tallest, area / Math.sqrt(ratio)); return [height * ratio, height]; });
  const cells = (area) => sizes(area).map(([width], i) => Math.max(width, labels[i] + 6));
  const sum = (list) => list.reduce((a, b) => a + b, 0);
  let area = 420;
  while (area > 60 && sum(cells(area)) + gap * (items.length - 1) > W - 2 * side) area -= 1;
  const between = (W - 2 * side - sum(cells(area))) / (items.length - 1);
  let left = side;
  items.forEach((item, i) => {
    const [width, height] = sizes(area)[i];
    item.querySelector("img").style.cssText = `width: ${width}px; height: ${height}px`;
    item.style.cssText = `left: ${left}px; bottom: ${floor}px; width: ${cells(area)[i]}px`;
    left += cells(area)[i] + between;
  });
}

const wanted = process.argv.slice(2);
const sites = JSON.parse(readFileSync(at("sites.json"), "utf8")).filter((s) => !wanted.length || wanted.includes(s.id));
mkdirSync(at("out"), { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 2 });
for (const s of sites) {
  const items = [];
  for (const i of s.items) items.push({ ...(await photo(i)), label: i.label });
  await page.setContent(html(s, items), { waitUntil: "load" });
  await page.evaluate(arrange, { ratios: items.map((i) => i.ratio), strip: s.strip === true, W, H });
  const picture = await sharp(await page.screenshot({ type: "png" })).jpeg({ quality: 86, mozjpeg: true }).toBuffer();
  writeFileSync(at(`out/${s.id}.jpg`), picture);
  console.log(`${s.id}: ${Math.round(picture.length / 1024)} KB`);
}
await browser.close();
