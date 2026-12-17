import { NextResponse } from "next/server";
import { KEYED_HEADERS } from "@/lib/data-product/auth";
import { keyFrom, reportPassValid, tierOf } from "@/lib/data-product/keys";
import { buildReport } from "@/lib/data-product/reports";
import { trackData } from "@/lib/data-product/events";

// A full TCG Prices Data report: for its buyer (?pass=, the 90-day report pass) or any Analyst or Pro key.
export const dynamic = "force-dynamic";

export async function GET(req: Request, { params }: { params: { id: string } }) {
  const id = params.id;
  const pass = new URL(req.url).searchParams.get("pass");
  const ok = (await reportPassValid(pass, id)) || !!(await tierOf(keyFrom(req))).tier;
  if (!ok) return NextResponse.json({ error: "This report needs its pass or a data key." }, { status: 401, headers: KEYED_HEADERS });
  const report = buildReport(id);
  if (!report) return NextResponse.json({ error: "No such report." }, { status: 404, headers: KEYED_HEADERS });
  trackData("data_api_call", { endpoint: "report", tier: pass ? "report" : "key" });
  return NextResponse.json(report, { headers: KEYED_HEADERS });
}
