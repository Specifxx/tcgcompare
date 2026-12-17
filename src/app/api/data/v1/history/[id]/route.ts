import { NextResponse } from "next/server";
import { authorize, KEYED_HEADERS } from "@/lib/data-product/auth";
import { dataMeta, dataProduct, isMarket, productHistory } from "@/lib/data-product/dataset";

// TCG Prices Data (Analyst and Pro): one product's labelled daily stores-only history, every market or ?market=US,
// optionally ?from=YYYY-MM-DD. Keyed, so never cached.
export const dynamic = "force-dynamic";

export async function GET(req: Request, { params }: { params: { id: string } }) {
  const gate = await authorize(req, "history");
  if (gate instanceof Response) return gate;
  const id = Number(params.id.replace(/\.json$/, ""));
  const product = Number.isInteger(id) ? dataProduct(id) : null;
  if (!product) return NextResponse.json({ error: "Unknown product id (TCGplayer product id)." }, { status: 404, headers: KEYED_HEADERS });
  const url = new URL(req.url);
  const m = url.searchParams.get("market")?.toUpperCase();
  const history = productHistory(id, isMarket(m) ? m : null, url.searchParams.get("from"));
  return NextResponse.json({ meta: dataMeta(gate.tier), product, history }, { headers: KEYED_HEADERS });
}
