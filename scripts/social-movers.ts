// Weekly "price movers" share images, one per game (owner's attention push, 2026-12-03). For each game, the sealed
// products of US$10 or more whose TCGplayer market price moved most in 7 days, drawn as a 1080×1350 card (Instagram
// portrait, fine on X) with the source, the data date and the page it links to. A game needs at least three moves of
// 5% or more, so a quiet week draws nothing rather than a list of noise. Real data only: the same committed files as the
// site (summaryOf().change7d, refCents), never a forecast. Images and captions go to OUT_DIR for the social thread;
// nothing is written to data/ and nothing here runs on Vercel.
//
//   npx tsx scripts/social-movers.ts [OUT_DIR]      (default: social-movers/<data date>)
import { mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { createRequire } from "node:module";
import { products, refCents, setById, summaryOf, meta } from "@/lib/data";
import { LINES } from "@/lib/lines";
import { money, pct } from "@/lib/format";
import { shortName } from "@/lib/names";
import { escapeHtml } from "@/lib/html";

// The slice of Playwright this script uses (it has no type package here).
interface PW { chromium: { launch(): Promise<{ newPage(o: object): Promise<{ setContent(h: string, o: object): Promise<void>; screenshot(o: { path: string }): Promise<void> }>; close(): Promise<void> }> } }

const MIN_CENTS = 1000;
const MIN_MOVE = 5;
const MIN_ROWS = 3;

interface Row { name: string; set: string; cents: number; change: number; slug: string }

export function gameMovers(lineId: string): { up: Row[]; down: Row[] } {
  const rows: Row[] = [];
  for (const p of products()) {
    if (p.kind !== "sealed") continue;
    const s = setById(p.setId);
    if (!s || s.line !== lineId || s.upcoming) continue;
    const c = summaryOf(p.id).change7d;
    const cents = refCents(p.id);
    if (c == null || cents == null || cents < MIN_CENTS || Math.abs(c) < MIN_MOVE) continue;
    rows.push({ name: shortName(p.name), set: s.name, cents, change: c, slug: p.slug });
  }
  return {
    up: rows.filter((r) => r.change > 0).sort((a, b) => b.change - a.change).slice(0, 5),
    down: rows.filter((r) => r.change < 0).sort((a, b) => a.change - b.change).slice(0, 3),
  };
}

const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);

function card(game: string, color: string, date: string, up: Row[], down: Row[], link: string, icon: string): string {
  const row = (r: Row) => `<div class="r"><span class="c ${r.change > 0 ? "u" : "d"}">${pct(r.change)}</span><span class="n">${escapeHtml(clip(r.name, 34))}</span><span class="p">${money(r.cents)}</span></div>`;
  const block = (title: string, rs: Row[]) => (rs.length ? `<h2>${title}</h2>${rs.map(row).join("")}` : "");
  return `<!doctype html><html><head><meta charset="utf-8"><style>
@import url('https://fonts.googleapis.com/css2?family=Archivo:wght@500;700;900&family=IBM+Plex+Mono:wght@600&display=swap');
*{box-sizing:border-box;margin:0}body{width:1080px;height:1350px;background:#0f172a;color:#f8fafc;font-family:Archivo,sans-serif;padding:72px 64px;display:flex;flex-direction:column}
.top{display:flex;align-items:center;gap:18px;font-size:30px;font-weight:700;color:#cbd5e1}.top img{width:56px;height:56px}
.k{margin-top:56px;font-size:30px;font-weight:700;color:${color};text-transform:uppercase;letter-spacing:.08em}
h1{font-size:76px;font-weight:900;line-height:1.02;margin-top:10px}
h2{font-size:30px;font-weight:700;color:#94a3b8;margin:40px 0 8px;text-transform:uppercase;letter-spacing:.06em}
.r{display:flex;align-items:baseline;gap:24px;font-size:34px;padding:14px 0;border-top:1px solid #1e293b}
.c{width:170px;font-family:'IBM Plex Mono',monospace;font-weight:600}.u{color:#4ade80}.d{color:#f87171}
.n{flex:1;font-weight:500;white-space:nowrap;overflow:hidden}.p{font-family:'IBM Plex Mono',monospace;color:#cbd5e1}
.f{margin-top:auto;font-size:24px;color:#94a3b8;line-height:1.5}.f b{color:#f8fafc}
</style></head><body>
<div class="top"><img src="data:image/svg+xml;base64,${Buffer.from(icon).toString("base64")}">TCG Prices</div>
<div class="k">${escapeHtml(game)} · week to ${date}</div>
<h1>Biggest sealed price moves this week</h1>
${block("Up", up)}${block("Down", down)}
<div class="f">Source: TCGplayer market price (recent sales, US$), 7-day change, products US$10+. Data ${date}.<br><b>${escapeHtml(link.replace("https://", ""))}</b></div>
</body></html>`;
}

async function main() {
  const date = (meta()?.updatedAt ?? new Date().toISOString()).slice(0, 10);
  const out = process.argv[2] ?? join("social-movers", date);
  mkdirSync(out, { recursive: true });
  const icon = readFileSync("public/icon.svg", "utf8");
  // Playwright is not a dependency of the site: the cloud image and CI runners carry it globally (require resolves it).
  const { chromium } = createRequire(import.meta.url)("playwright") as PW;
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1080, height: 1350 }, deviceScaleFactor: 1 });
  const captions: string[] = [`# Price movers, week to ${date}`, "", "Source: TCGplayer market price, 7-day change, sealed products US$10+. One image per game with 3+ moves of 5% or more.", ""];
  for (const line of LINES) {
    const { up, down } = gameMovers(line.id);
    if (up.length + down.length < MIN_ROWS) continue;
    const link = `https://tcgprices.app/games/${line.slug}?utm_source=social&utm_medium=social&utm_campaign=movers-${date}`;
    const shown = `https://tcgprices.app/games/${line.slug}`;
    await page.setContent(card(line.name, line.color, date, up, down, shown, icon), { waitUntil: "networkidle" });
    await page.screenshot({ path: join(out, `${line.id}.png`) });
    const top = up[0] ?? down[0];
    captions.push(`## ${line.name} (${line.id}.png)`, "", `${line.short} sealed this week: ${top.name} ${pct(top.change)} to ${money(top.cents)} on TCGplayer's market price.${up.length && down.length ? ` Biggest drop: ${down[0].name} ${pct(down[0].change)}.` : ""} Every store's price: ${link}`, "");
  }
  await browser.close();
  writeFileSync(join(out, "captions.md"), captions.join("\n"));
  console.log(`wrote ${captions.filter((l) => l.startsWith("## ")).length} images to ${out}`);
}

if (process.argv[1]?.endsWith("social-movers.ts")) main().catch((e) => { console.error(e); process.exit(1); });
