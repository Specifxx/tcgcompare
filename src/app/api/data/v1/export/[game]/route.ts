import { gzipSync } from "node:zlib";
import { NextResponse } from "next/server";
import { authorize, KEYED_HEADERS } from "@/lib/data-product/auth";
import { dataGames, historyCsv } from "@/lib/data-product/dataset";
import { trackData } from "@/lib/data-product/events";

// TCG Prices Data: a game's whole labelled daily history as gzipped CSV (Analyst and Pro); "all" is every game (Pro).
export const dynamic = "force-dynamic";

export async function GET(req: Request, { params }: { params: { game: string } }) {
  const game = params.game.replace(/\.csv(\.gz)?$/, "");
  const all = game === "all";
  if (!all && !dataGames().some((g) => g.slug === game)) return NextResponse.json({ error: "Unknown game. See /api/data/v1/products.json for game slugs." }, { status: 404, headers: KEYED_HEADERS });
  const gate = await authorize(req, all ? "export_all" : "export", all ? "pro" : "analyst");
  if (gate instanceof Response) return gate;
  trackData("data_export", { game, tier: gate.tier });
  const body = gzipSync(historyCsv(all ? null : game));
  return new Response(body, {
    headers: { ...KEYED_HEADERS, "Content-Type": "application/gzip", "Content-Disposition": `attachment; filename="tcgprices-${game}-store-price-history.csv.gz"` },
  });
}
