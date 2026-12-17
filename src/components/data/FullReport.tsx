"use client";

import { useEffect, useState } from "react";
import { BuyData } from "./BuyData";

// The paid part of a report: fetched with the buyer's pass (?pass= or this browser's saved pass) or a data key saved here.
type Move = { id: number; name: string; set: string; type: string; url: string; from: number; to: number; pct: number };
type MarketStat = { market: string; currency: string; tracked: number; compared: number; medianPct: number | null; up: number; down: number; restocks: number; sellouts: number };
type Report = { markets: MarketStat[]; risers: Move[]; fallers: Move[]; byType: { type: string; compared: number; medianPct: number }[] };

const pct = (v: number | null) => (v == null ? "n/a" : `${v > 0 ? "+" : ""}${v.toFixed(1)}%`);
const usd = (c: number) => `$${(c / 100).toFixed(2)}`;

function Moves({ title, list }: { title: string; list: Move[] }) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-lg font-bold">{title}</h2>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead><tr className="text-left text-xs text-muted"><th className="py-1 pr-2">Product</th><th className="py-1 pr-2">Type</th><th className="py-1 pr-2">From</th><th className="py-1 pr-2">To</th><th className="py-1">Move</th></tr></thead>
          <tbody>
            {list.map((m) => (
              <tr key={m.id} className="border-t border-line">
                <td className="py-1 pr-2"><a className="link" href={m.url}>{m.name}</a><div className="text-xs text-muted">{m.set}</div></td>
                <td className="py-1 pr-2">{m.type}</td>
                <td className="py-1 pr-2">{usd(m.from)}</td>
                <td className="py-1 pr-2">{usd(m.to)}</td>
                <td className="py-1">{pct(m.pct)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function FullReport({ id, title }: { id: string; title: string }) {
  const [r, setR] = useState<Report | null>(null);
  const [state, setState] = useState<"checking" | "locked" | "ok">("checking");
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("pass");
    let pass = q;
    try {
      if (q) localStorage.setItem(`tcgp-report:${id}`, q);
      pass = q ?? localStorage.getItem(`tcgp-report:${id}`);
    } catch { /* private mode */ }
    let key: string | null = null;
    try { key = localStorage.getItem("tcgp-data-key"); } catch { /* */ }
    if (!pass && !key) return setState("locked");
    fetch(`/api/data/v1/report/${id}${pass ? `?pass=${encodeURIComponent(pass)}` : ""}`, { headers: key ? { Authorization: `Bearer ${key}` } : {} })
      .then((res) => (res.ok ? res.json() : null))
      .then((j: Report | null) => {
        if (j) {
          setR(j);
          setState("ok");
        } else setState("locked");
      })
      .catch(() => setState("locked"));
  }, [id]);
  if (state === "checking") return null;
  if (state === "locked" || !r)
    return (
      <section className="card-surface flex flex-col gap-3 p-4">
        <h2 className="text-lg font-bold">The full report</h2>
        <p className="text-sm">Every market&apos;s numbers, the top 25 risers and fallers in US stores with prices, and moves by product type. Yours for 90 days.</p>
        <div className="self-start"><BuyData report={id} title={title} label="Buy the full report, US$15" /></div>
      </section>
    );
  return (
    <>
      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-bold">By market</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="text-left text-xs text-muted"><th className="py-1 pr-2">Market</th><th className="py-1 pr-2">Tracked</th><th className="py-1 pr-2">Rose</th><th className="py-1 pr-2">Fell</th><th className="py-1 pr-2">Median move</th><th className="py-1 pr-2">Restocks</th><th className="py-1">Sell-outs</th></tr></thead>
            <tbody>
              {r.markets.map((m) => (
                <tr key={m.market} className="border-t border-line">
                  <td className="py-1 pr-2">{m.market} ({m.currency})</td><td className="py-1 pr-2">{m.tracked}</td><td className="py-1 pr-2">{m.up}</td><td className="py-1 pr-2">{m.down}</td><td className="py-1 pr-2">{pct(m.medianPct)}</td><td className="py-1 pr-2">{m.restocks}</td><td className="py-1">{m.sellouts}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <Moves title="Biggest risers, US stores (US$20 and up)" list={r.risers} />
      <Moves title="Biggest fallers, US stores (US$20 and up)" list={r.fallers} />
      {r.byType.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="text-lg font-bold">By product type, US stores</h2>
          <ul className="list-disc pl-5 text-sm">{r.byType.map((t) => <li key={t.type}>{t.type}: median {pct(t.medianPct)} over {t.compared} products</li>)}</ul>
        </section>
      )}
    </>
  );
}
