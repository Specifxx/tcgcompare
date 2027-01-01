// The Spread's share charts (owner via the community thread, 2026-12-03: "attention is all we need"; every edition ships
// 2 to 3 chart images for X and press). Drawn only from the frozen edition file (lib/spread-store.ts), so a chart can
// never show a number the edition does not: each carries the source, the edition and the day its prices were read.
// Built once per edition at deploy (force-static), never on a request.
import { ImageResponse } from "next/og";
import { SITE } from "@/site.config";
import { SITE_URL } from "@/lib/site";
import { editionById, editions } from "@/lib/spread-store";
import { SPREAD_CHARTS as CHARTS, SPREAD_PATH, type Edition } from "@/lib/spread";
import { MARKET_LABEL, type Market } from "@/lib/site-types";

export const dynamic = "force-static";
export const dynamicParams = false;

export const generateStaticParams = () => editions().flatMap((e) => CHARTS.map((c) => ({ edition: e.id, n: c.n })));

const W = 1200, H = 675;
const BLUE = "#2457e0", RED = "#e0453a", GREY = "#94a3b8", INK = "#0f172a", MUTED = "#475569";
const day = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const dm = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const label = (m: Market) => MARKET_LABEL[m] ?? m;

function Bars({ rows, max, unit = "%" }: { rows: { label: string; a: number; b?: number; note?: string }[]; max: number; unit?: string }) {
  const track = 560;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 22, flexShrink: 0 }}>
      {rows.map((r) => (
        <div key={r.label} style={{ display: "flex", alignItems: "center" }}>
          <div style={{ width: 250, fontSize: 24, color: INK, fontWeight: 700 }}>{r.label}</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 4, width: track }}>
            <div style={{ display: "flex", alignItems: "center" }}>
              <div style={{ width: Math.max(4, (r.a / max) * track), height: 20, background: BLUE, borderRadius: 4 }} />
              <div style={{ marginLeft: 10, fontSize: 22, fontWeight: 800, color: BLUE }}>{`${r.a.toFixed(1)}${unit}`}</div>
            </div>
            {r.b != null && (
              <div style={{ display: "flex", alignItems: "center" }}>
                <div style={{ width: Math.max(4, (r.b / max) * track), height: 12, background: GREY, borderRadius: 3 }} />
                <div style={{ marginLeft: 10, fontSize: 18, color: MUTED }}>{`${r.b.toFixed(1)}${unit}`}</div>
              </div>
            )}
          </div>
          {r.note && <div style={{ marginLeft: "auto", fontSize: 18, color: MUTED }}>{r.note}</div>}
        </div>
      ))}
    </div>
  );
}

function chart(e: Edition, n: string) {
  const url = `${SITE_URL.replace(/^https?:\/\//, "")}${SPREAD_PATH}/${e.id}`;
  let title = "", sub = "", legend = "", body: JSX.Element | null = null;
  if (n === "1") {
    const rows = e.markets.filter((m) => m.gap).map((m) => ({ label: label(m.market), a: m.gap!.toMedian, b: m.gap!.toDearest, note: `${m.gap!.n.toLocaleString("en-US")} products` }));
    title = "The same sealed product, store to store";
    sub = `How much more the typical store charged than the cheapest, ${day(e.gapDate)}`;
    legend = "Blue: typical store vs cheapest · Grey: dearest store vs cheapest · each market in its own currency";
    body = <Bars rows={rows} max={Math.max(...rows.map((r) => r.b ?? r.a))} />;
  } else if (n === "2") {
    const us = e.markets.find((m) => m.market === "US");
    const rows = (us?.types ?? []).slice(0, 6).map((t) => ({ label: t.type, a: t.gap.toMedian, b: t.gap.toDearest, note: `${t.gap.n} products` }));
    title = "Where shopping around pays most in the US";
    sub = `Typical US store vs the cheapest, by product type, ${day(e.gapDate)}`;
    legend = "Blue: typical store vs cheapest · Grey: dearest store vs cheapest";
    body = <Bars rows={rows} max={Math.max(1, ...rows.map((r) => r.b ?? r.a))} />;
  } else {
    const ev = e.events.find((x) => x.label === "Black Friday") ?? e.events.find((x) => x.label === "Boxing Day") ?? e.events[0];
    const rows = (ev?.markets ?? []).map((m) => ({ label: label(m.market), a: m.change.fell, b: m.change.rose }));
    title = ev ? `${ev.label}: most prices did not move` : "Sale days";
    sub = ev ? `Share of products cheaper or dearer at the cheapest store, ${dm(ev.day)} vs ${dm(ev.vs)} ${ev.day.slice(0, 4)}` : "";
    legend = "Blue: cheaper · Grey: dearer · the rest did not move";
    body = <Bars rows={rows} max={Math.max(1, ...rows.map((r) => Math.max(r.a, r.b ?? 0)))} />;
  }
  return (
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: "#ffffff", padding: "36px 56px 30px", fontFamily: "sans-serif" }}>
      <div style={{ display: "flex", fontSize: 22, fontWeight: 800, color: BLUE, letterSpacing: 1, flexShrink: 0 }}>{`THE SPREAD · ${e.title.replace(/^The Spread,\s*/, "").toUpperCase()}`}</div>
      <div style={{ display: "flex", fontSize: 44, fontWeight: 900, color: INK, marginTop: 6, flexShrink: 0 }}>{title}</div>
      <div style={{ display: "flex", fontSize: 24, color: MUTED, marginTop: 4, flexShrink: 0 }}>{sub}</div>
      {body}
      <div style={{ display: "flex", flexDirection: "column", marginTop: "auto", fontSize: 18, color: MUTED }}>
        <div style={{ display: "flex" }}>{legend}</div>
        <div style={{ display: "flex", marginTop: 6, color: INK }}>
          <span style={{ fontWeight: 800, color: RED, marginRight: 8 }}>Source:</span>
          {`${SITE.name}, store prices only, never converted · ${url} · CC BY 4.0`}
        </div>
      </div>
    </div>
  );
}

export function GET(_req: Request, { params }: { params: { edition: string; n: string } }) {
  const e = editionById(params.edition);
  if (!e || !CHARTS.some((c) => c.n === params.n)) return new Response("Not found", { status: 404 });
  return new ImageResponse(chart(e, params.n), {
    width: W,
    height: H,
    headers: { "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800", "X-Robots-Tag": "noindex" },
  });
}
