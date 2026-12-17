// One gate for every keyed TCG Prices Data endpoint: the key's tier (keys.ts), the plan's floor and the fair-use limit.
import { NextResponse } from "next/server";
import { keyFrom, tierOf, underLimit, type Tier } from "./keys";
import { trackData } from "./events";

export const KEYED_HEADERS = { "Cache-Control": "private, no-store", "Access-Control-Allow-Origin": "*", "X-Robots-Tag": "noindex" } as const;

const err = (status: number, error: string) => NextResponse.json({ error, docs: "https://tcgprices.app/data/docs", pricing: "https://tcgprices.app/data/pricing" }, { status, headers: KEYED_HEADERS });

export async function authorize(req: Request, endpoint: string, need: Tier = "analyst"): Promise<{ tier: Tier; id: string } | Response> {
  const { tier, id } = await tierOf(keyFrom(req));
  if (!tier || !id) {
    trackData("data_api_refused", { endpoint, reason: keyFrom(req) ? "bad_key" : "no_key" });
    return err(401, "This endpoint needs a TCG Prices Data key: Authorization: Bearer <key>.");
  }
  if (need === "pro" && tier !== "pro") {
    trackData("data_api_refused", { endpoint, reason: "tier" });
    return err(403, "This endpoint is part of the Pro plan.");
  }
  if (!underLimit(id, tier)) {
    trackData("data_api_refused", { endpoint, reason: "limit" });
    return err(429, "Daily fair-use limit reached for this key. It resets at 00:00 UTC.");
  }
  trackData("data_api_call", { endpoint, tier });
  return { tier, id };
}
