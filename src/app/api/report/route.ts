// POST /api/report: "Report a wrong price" and "Suggest a store", filed in the
// private reports repo (src/lib/reports-github.ts). POST only, so no crawler or
// page view ever runs it.
import { handleReportPost, reportsToken, type Report } from "@/lib/reports-github";
import { SITE } from "@/site.config";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function POST(req: Request) {
  return handleReportPost(req, `${SITE.key}compare`, { email: SITE.supportEmail, also: viaRift });
}

// Fallback (owner, 2026-12-04: "make sure suggest a store works"): without REPORTS_GITHUB_TOKEN every report
// answers 503 (it was missing here until 2026-12-28). While the key is missing, a store suggestion still goes to RiftCompare's own suggest-a-store
// endpoint (server to server, so no CORS), which saves it, emails the owner and files the reports copy. Only kind
// "suggest-store": nothing about the visitor is sent, only the store, its site, the market and the note.
const RIFT_COUNTRIES = new Set(["AU", "US", "UK", "SG", "CA", "EU"]);
async function viaRift(r: Report): Promise<boolean> {
  if (reportsToken() || r.kind !== "suggest-store" || !r.store || !r.storeUrl) return false;
  const country = (r.region || "").toUpperCase();
  const res = await fetch("https://riftcompare.com/api/stores/suggest", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      storeName: r.store,
      storeUrl: r.storeUrl,
      country: RIFT_COUNTRIES.has(country) ? country : "OTHER",
      note: `[via TCG Prices${r.region ? `, ${r.region}` : ""}] ${r.note ?? ""}`.trim(),
    }),
    signal: AbortSignal.timeout(8000),
  });
  return res.ok;
}
