import { NextResponse } from "next/server";
import { packFileUrl, VIRTUAL_PACKS, virtualPack, type PackFile } from "@/lib/virtual-pack";
import { SITE } from "@/site.config";

// GET /api/opener/<TCGplayer set id>: one set's virtual pack (lib/virtual-pack.ts), fetched by the browser when the opener comes near the
// screen. Kept by Vercel's CDN for a day, so Rip the Box is asked once a day per set. A failed read is never kept.
export const dynamic = "force-dynamic";

const CDN = { "Cache-Control": "public, max-age=3600", "Vercel-CDN-Cache-Control": "public, s-maxage=86400, stale-while-revalidate=86400" };

export async function GET(_req: Request, { params }: { params: { set: string } }) {
  const file = VIRTUAL_PACKS[Number(params.set)];
  if (!file) return NextResponse.json({ error: "no published pull rates for that set" }, { status: 404, headers: CDN });
  const got = await fetch(packFileUrl(file), { cache: "no-store", signal: AbortSignal.timeout(8000) })
    .then((r) => (r.ok ? (r.json() as Promise<PackFile>) : null))
    .catch(() => null);
  const pack = virtualPack(got, { back: SITE.name.split(" "), site: SITE.domain }, SITE.key);
  if (!pack) return NextResponse.json({ error: "not available" }, { status: 502, headers: { "Cache-Control": "no-store" } });
  return NextResponse.json(pack, { headers: CDN });
}
