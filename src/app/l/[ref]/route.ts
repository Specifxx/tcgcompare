// The short link a shared TCGplayer/eBay/Amazon link becomes (lib/link-wrap.ts, /tools/share-link, the hub bot's /wrap): it opens
// our own product page for that TCGplayer id, else our search for the link's words. Never a marketplace, never an open redirect:
// the target is always a path on this site. One Vercel event per human visit (wrap_visit { surface, from, matched }) counts what
// each place a link was shared brings; a bot or preview fetcher is sent on but not counted.
import { NextResponse } from "next/server";
import { track } from "@vercel/analytics/server";
import { productById } from "@/lib/data";
import { wrapFrom, wrapSurface, wrapTarget } from "@/lib/link-wrap";
import { looksLikeBot } from "@/lib/bot-click";

export const dynamic = "force-dynamic";

export async function GET(req: Request, { params }: { params: { ref: string } }) {
  const u = new URL(req.url);
  const { path, matched } = wrapTarget(params.ref, u.searchParams, (id) => productById(id)?.slug ?? null);
  if (req.method === "GET" && !looksLikeBot(req.headers) && !!req.headers.get("accept-language")) {
    const evt = { surface: wrapSurface(u.searchParams.get("s")) ?? "other", from: wrapFrom(u.searchParams.get("f")) ?? "tcgp", matched };
    console.log(JSON.stringify({ evt: "wrap_visit", ...evt }));
    try {
      // Two properties (Vercel keeps two per custom event); `matched` stays in the log line.
      await track("wrap_visit", { surface: evt.surface, from: evt.from });
    } catch {}
  }
  const res = NextResponse.redirect(new URL(path, u.origin), 302);
  res.headers.set("X-Robots-Tag", "noindex, nofollow");
  res.headers.set("Cache-Control", "private, no-store");
  return res;
}

export async function HEAD(req: Request, ctx: { params: { ref: string } }) {
  return GET(req, ctx);
}
