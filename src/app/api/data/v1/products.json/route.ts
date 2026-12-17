import { dataMeta, dataProducts, productHistory } from "@/lib/data-product/dataset";

// TCG Prices Data, free tier: every sealed product the history covers, with its latest clean cheapest store price per
// market. Built with the deploy and served as a file (no function runs), CC BY 4.0 like the open data.
export const dynamic = "force-static";

export function GET() {
  const products = dataProducts().map((d) => {
    const h = productHistory(d.id) ?? {};
    const latest: Record<string, { currency: string; cents: number | null; date: string }> = {};
    for (const [m, s] of Object.entries(h)) {
      const last = s!.days[s!.days.length - 1];
      latest[m] = { currency: s!.currency, cents: last?.clean ?? null, date: last?.d ?? "" };
    }
    return { ...d, latest };
  });
  return new Response(JSON.stringify({ meta: dataMeta(null), count: products.length, products }), {
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "public, s-maxage=86400", "Access-Control-Allow-Origin": "*", "X-Data-Licence": "CC BY 4.0" },
  });
}
