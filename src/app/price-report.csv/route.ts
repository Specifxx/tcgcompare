import { OPEN_LICENCE } from "@/lib/open-data";
import { priceReport, reportCsv } from "@/lib/price-report";
import { SITE_URL } from "@/lib/site";

// The price report's table as a file (lib/price-report.ts): store prices only. Built with the deploy; no function runs for it.
export const dynamic = "force-static";

export function GET() {
  const r = priceReport();
  return new Response(r ? reportCsv(r, SITE_URL) : "", {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'inline; filename="tcgprices-price-report.csv"',
      "Cache-Control": "public, s-maxage=86400",
      "Access-Control-Allow-Origin": "*",
      "X-Data-Licence": OPEN_LICENCE,
    },
  });
}
