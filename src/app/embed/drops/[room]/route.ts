import { SITE } from "@/site.config";
import { SITE_URL } from "@/lib/site";
import { productById, setById } from "@/lib/data";
import { shortName } from "@/lib/names";
import { money } from "@/lib/format";
import { CURRENCY } from "@/lib/site-types";
import { readDropLog } from "@/lib/sniper-board";
import { DROP_ROOM_KEYS, dropHref, dropsFor, dropsWidgetHtml, type DropRoom } from "@/lib/drops-embed";

// The Sealed Sniper drops widget (lib/drops-embed.ts): one static copy per room, rebuilt with each release, like the
// price index widget. It reads only the posted-drop log the /restocks page reads.
export const dynamic = "force-static";
export const dynamicParams = false;
export const generateStaticParams = () => DROP_ROOM_KEYS.map((room) => ({ room }));

export function GET(_req: Request, { params }: { params: { room: string } }) {
  const room = params.room as DropRoom;
  if (!DROP_ROOM_KEYS.includes(room)) return new Response("Not found", { status: 404 });
  const stores = new Map(SITE.stores.map((s) => [s.key, s]));
  const lineOf = (id: number) => { const p = productById(id); return p ? setById(p.setId)?.line ?? null : null; };
  const all = (readDropLog()?.drops ?? []).filter((d) => productById(d.p) && stores.has(d.s));
  const rows = dropsFor(room, all, lineOf).map((d) => {
    const p = productById(d.p)!, s = stores.get(d.s)!;
    return {
      name: shortName(p.name),
      store: s.name,
      price: money(d.c, CURRENCY[s.market]),
      what: d.kind === "drop" ? `${d.pct}% lower` : d.kind === "preorder" ? "Pre-order" : "Back in stock",
      href: dropHref(SITE_URL, p.slug, room),
    };
  });
  const html = dropsWidgetHtml({ site: SITE.name, siteUrl: SITE_URL, room, rows });
  return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8", "X-Robots-Tag": "noindex", "Cache-Control": "public, s-maxage=86400", "Access-Control-Allow-Origin": "*" } });
}
