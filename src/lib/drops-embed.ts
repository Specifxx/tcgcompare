// The Sealed Sniper drops widget (/embed/drops/<room>; Discord hub's embed spec, 2026-11-26, built 2026-12-03 for the
// top-of-funnel push). One game per widget, the same drops the Sniper posted to that game's Discord room
// (data/public/sniper-drops.json, lib/sniper-board.ts), newest first, each linked to its comparison page here, and one
// quiet hub link under the list. Plain HTML, noindex, nothing that moves the host page.
import { esc } from "./embed";
import type { LoggedDrop } from "./sniper-board";

/** The hub's rooms (partner-kit.md). "all" is #sealed-sniper; Pokémon joins through the hub invite. */
export const DROP_ROOMS = {
  all: { name: "Every game", invite: "https://discord.gg/s8YRcSgxRy" },
  pokemon: { name: "Pokémon", invite: "https://discord.gg/s8YRcSgxRy" },
  "one-piece": { name: "One Piece", invite: "https://discord.gg/zkUVnPbaHD" },
  riftbound: { name: "Riftbound", invite: "https://discord.gg/5pdA3QVPBS" },
  magic: { name: "Magic", invite: "https://discord.gg/6pTeNX8Y5k" },
  lorcana: { name: "Lorcana", invite: "https://discord.gg/SRrMNdKbDp" },
  yugioh: { name: "Yu-Gi-Oh!", invite: "https://discord.gg/Dg4qYhAV7X" },
  other: { name: "More TCGs", invite: "https://discord.gg/gvRKMSq2Ym" },
} as const;
export type DropRoom = keyof typeof DROP_ROOMS;
export const DROP_ROOM_KEYS = Object.keys(DROP_ROOMS) as DropRoom[];
export const DROPS_SHOWN = 5;

const LINE_ROOM: Record<string, DropRoom> = { pkm: "pokemon", pkj: "pokemon", op: "one-piece", rb: "riftbound", mtg: "magic", lor: "lorcana", ygo: "yugioh" };
/** The room a game line's drops are posted to. */
export const roomOfLine = (lineId: string | null | undefined): DropRoom => (lineId ? LINE_ROOM[lineId] ?? "other" : "other");

/** Pure: the room's newest drops, at most `k`. */
export function dropsFor(room: DropRoom, drops: readonly LoggedDrop[], lineOf: (productId: number) => string | null, k = DROPS_SHOWN): LoggedDrop[] {
  return drops.filter((d) => room === "all" || roomOfLine(lineOf(d.p)) === room).slice(0, k);
}

export interface DropRow { name: string; store: string; price: string; what: string; href: string }

/** The tracked product link; the inline script swaps utm_source for the host page's own host. */
export const dropHref = (siteUrl: string, slug: string, room: DropRoom) =>
  `${siteUrl}/card/${slug}?utm_source=embed&utm_medium=embed&utm_campaign=sniper-${room}`;

export function dropsWidgetHtml(w: { site: string; siteUrl: string; room: DropRoom; rows: DropRow[] }): string {
  const r = DROP_ROOMS[w.room];
  const list = w.rows.length
    ? w.rows.map((d) => `<li><a href="${esc(d.href)}" target="_blank" rel="noopener"><span class="n">${esc(d.name)}</span><span class="w">${esc(d.what)} at ${esc(d.store)}</span><span class="p">${esc(d.price)}</span></a></li>`).join("")
    : `<li class="e">No drops posted in the last two weeks. New ones appear here as the Sniper posts them.</li>`;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>${esc(r.name)} sealed drops</title>
<style>*{box-sizing:border-box;margin:0;padding:0}html,body{background:transparent;font-family:ui-sans-serif,system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#0f172a}a{text-decoration:none;color:inherit}
.c{border:1px solid #d6dae1;border-radius:12px;background:#fff;padding:12px}.h{font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#64748b;margin-bottom:6px}
ol{list-style:none}li a{display:grid;grid-template-columns:1fr auto;gap:0 8px;padding:7px 0;border-top:1px solid #eef0f3}li:first-child a{border-top:0}li a:hover .n{text-decoration:underline}
.n{font-size:13px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.p{font-size:13px;font-weight:800;grid-row:span 2;align-self:center}.w{font-size:11px;color:#64748b}.e{font-size:12px;color:#64748b}
.f{display:flex;justify-content:space-between;gap:8px;margin-top:6px;font-size:11px;color:#64748b}.f a{color:#2457e0}</style></head>
<body><div class="c"><div class="h">${esc(r.name)} sealed drops</div><ol>${list}</ol></div><div class="f"><a href="${esc(r.invite)}" target="_blank" rel="noopener">Get these in your Discord</a><a href="${esc(w.siteUrl)}/restocks?utm_source=embed&amp;utm_medium=embed&amp;utm_campaign=sniper-${w.room}" target="_blank" rel="noopener">Drops by ${esc(w.site)}</a></div>
<script>try{var h=new URL(document.referrer).hostname;if(h)for(var a of document.querySelectorAll('a[href*="utm_source=embed"]'))a.href=a.href.replace("utm_source=embed","utm_source="+encodeURIComponent(h))}catch(e){}</script></body></html>`;
}

export function dropsWidgetSnippet(siteUrl: string, siteName: string, room: DropRoom): string {
  const r = DROP_ROOMS[room];
  return `<iframe src="${siteUrl}/embed/drops/${room}" width="100%" height="300" style="border:0" loading="lazy" title="${esc(r.name)} sealed drops"></iframe>\n<p style="font-size:12px;margin:2px 0 0"><a href="${siteUrl}/restocks">${esc(r.name)} restocks and price drops from ${esc(siteName)}</a></p>`;
}
