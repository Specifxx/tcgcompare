import { NextResponse } from "next/server";
import { authorize, KEYED_HEADERS } from "@/lib/data-product/auth";
import { DAILY_CALLS } from "@/lib/data-product/keys";
import { dataMeta } from "@/lib/data-product/dataset";

// Is my key working? Its plan, its fair-use limit and the data's licence.
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const gate = await authorize(req, "me");
  if (gate instanceof Response) return gate;
  return NextResponse.json({ plan: gate.tier, dailyCalls: DAILY_CALLS[gate.tier], meta: dataMeta(gate.tier) }, { headers: KEYED_HEADERS });
}
