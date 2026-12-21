"use client";
// Pick a product for the price checker (lib/good-price.ts): type a few words, choose from the top 200, land on its checker page where
// you type the price. The list comes with the page (about 200 short rows); nothing is fetched.
import { useMemo, useState } from "react";
import Link from "@/components/Link";
import { goodPricePath } from "@/lib/good-price";

const fold = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();

export function GoodPricePicker({ picks }: { picks: [slug: string, name: string, set: string][] }) {
  const [q, setQ] = useState("");
  const rows = useMemo(() => picks.map(([slug, name, set]) => ({ slug, name, set, hay: fold(`${name} ${set}`) })), [picks]);
  const words = fold(q).split(" ").filter(Boolean);
  const hits = words.length ? rows.filter((r) => words.every((w) => r.hay.includes(w))).slice(0, 8) : [];
  return (
    <section aria-label="Pick a product" className="card-surface mt-6 p-4 sm:p-6" data-tool="good-price-pick">
      <label className="block">
        <span className="mb-1.5 block text-sm font-semibold">Pick a product, then type its price</span>
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="e.g. Prismatic Evolutions booster bundle"
          autoComplete="off"
          className="h-11 w-full min-w-0 rounded-xl border border-ink-700 bg-ink-900 px-3 text-base outline-none focus:border-brand"
        />
      </label>
      {words.length > 0 && (
        <ul className="mt-3 divide-y divide-ink-700 overflow-hidden rounded-xl border border-ink-700" aria-live="polite">
          {hits.length ? (
            hits.map((h) => (
              <li key={h.slug}>
                <Link href={goodPricePath(h.slug)} className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-ink-800">
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">{h.name}</span>
                    {h.set && <span className="block truncate text-xs text-muted">{h.set}</span>}
                  </span>
                  <span className="shrink-0 text-sm font-semibold text-brand">Check a price →</span>
                </Link>
              </li>
            ))
          ) : (
            <li className="px-4 py-3 text-sm text-muted">Not in the top {picks.length}. Paste the store’s link below, or use the search at the top of the page.</li>
          )}
        </ul>
      )}
    </section>
  );
}
