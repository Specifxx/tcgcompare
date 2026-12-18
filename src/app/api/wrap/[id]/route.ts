import { productById } from "@/lib/data";
import { shortName } from "@/lib/names";

// GET /api/wrap/<tcgplayer id>: the product a TCGplayer link names, if we carry it, for the share-link tool's "Opens: …" line
// (lib/link-wrap.ts). Committed data only, cached by the CDN for a day; /api/ is out of robots.txt.
export const dynamic = "force-dynamic";
const CDN = "public, s-maxage=86400, stale-while-revalidate=86400";
const headers = { "Cache-Control": "public, max-age=3600", "CDN-Cache-Control": CDN, "Vercel-CDN-Cache-Control": CDN };

export function GET(_req: Request, { params }: { params: { id: string } }) {
  const p = /^\d{1,9}$/.test(params.id) ? productById(Number(params.id)) : null;
  if (!p) return Response.json({ found: false }, { headers });
  return Response.json({ found: true, name: shortName(p.name), href: `/card/${p.slug}` }, { headers });
}
