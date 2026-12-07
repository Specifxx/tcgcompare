"use client";
import { useEffect, useState } from "react";
import { track } from "@vercel/analytics";
import type { OpenHit } from "@/lib/card-collection";
import { singleRows, singlesSearchApi, singlesSearchPage, type SingleRow } from "@/lib/singles-search";

/**
 * "Single cards" under the sealed results of /search (lib/singles-search.ts): the singles app's own search for the same
 * words, asked from the browser (CDN-cached, no credentials). Shows nothing until it has a card, and nothing on an error, so
 * a slow or missing singles app never blocks the sealed results.
 */
export function SinglesHits({ q }: { q: string }) {
  const [rows, setRows] = useState<SingleRow[] | null>(null);
  const [total, setTotal] = useState(0);
  useEffect(() => {
    setRows(null);
    if (q.trim().length < 2) return;
    let live = true;
    fetch(singlesSearchApi(q), { credentials: "omit" })
      .then((r) => (r.ok ? (r.json() as Promise<{ total?: number; hits?: OpenHit[] }>) : null))
      .then((d) => {
        if (!live || !d?.hits) return;
        setRows(singleRows(d.hits));
        setTotal(d.total ?? d.hits.length);
      })
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [q]);
  if (!rows?.length) return null;
  return (
    <section data-singles-hits aria-labelledby="singles-hits-h" className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="singles-hits-h" className="text-lg font-bold">Single cards</h2>
        <a className="link text-sm" href={singlesSearchPage(q)} onClick={() => track("search_singles_all", { q: q.toLowerCase().slice(0, 40) })}>
          See all {total > rows.length ? total.toLocaleString("en-US") : ""} cards
        </a>
      </div>
      <ul className="flex flex-col gap-1">
        {rows.map((r) => (
          <li key={r.href}>
            <a href={r.href} onClick={() => track("search_single", { q: q.toLowerCase().slice(0, 40) })} className="flex items-center gap-3 rounded-xl px-3 py-2 hover:bg-raised">
              <img src={r.img} alt={r.name} width={40} height={56} className="h-14 w-10 rounded object-contain" loading="lazy" />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium text-ink">{r.name}</span>
                <span className="block truncate text-xs text-muted">{r.sub}</span>
              </span>
              {r.price && (
                <span className="text-right">
                  <span className="tabular block text-sm font-semibold text-brand">{r.price}</span>
                  <span className="block text-[11px] text-muted">TCGplayer market</span>
                </span>
              )}
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
