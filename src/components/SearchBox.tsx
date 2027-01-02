"use client";
import { bxArmNow } from "@/lib/bx";
import { useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { SITE } from "@/site.config";
import { Icon } from "./Icon";
import type { OpenHit } from "@/lib/card-collection";
import { singleRows, singlesSearchApi } from "@/lib/singles-search";

interface Hit { slug: string; href?: string; name: string; set: string; image: string | null; price: string; kind: string }

/**
 * The search box (the engine's look, from MTG Compare): one rounded field with the glass, suggestions under it from /api/search
 * (CDN-cached per lower-cased query). `size="sm"` is the header's one-row box; `big` the hero's. The list is an ARIA listbox the
 * arrow keys move through; Enter opens the active hit, or the search page for the typed words.
 */
export function SearchBox({ big = false, size, placeholder }: { big?: boolean; size?: "sm"; placeholder?: string }) {
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<Hit[]>([]);
  const [corrected, setCorrected] = useState<string | null>(null);
  const [card, setCard] = useState<string | null>(null); // the card number the sets were found by
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const router = useRouter();
  const id = useId();
  const t = useRef<ReturnType<typeof setTimeout>>();
  const latest = useRef("");
  useEffect(() => {
    clearTimeout(t.current);
    setActive(-1);
    if (q.trim().length < 2) return setHits([]);
    t.current = setTimeout(async () => {
      const key = q.trim().toLowerCase();
      latest.current = key;
      try {
        // Lower-cased so "Dark Magician" and "dark magician" share one CDN entry.
        const r = await fetch(`/api/search?q=${encodeURIComponent(key)}`);
        const d = (await r.json()) as { hits: Hit[]; corrected?: string; popular?: Hit[]; lead?: Hit[]; sets?: Hit[]; card?: string };
        if (latest.current !== key) return;
        // Boxes and cases (api/search `lead`): the set's case and box first, for the programme's "on" arm only.
        if (d.lead?.length && d.hits.length && bxArmNow() === "on") d.hits = [...d.lead, ...d.hits.filter((h) => !d.lead!.some((l) => l.slug === h.slug))].slice(0, Math.max(8, d.hits.length));
        // A typo finds its nearest words ("charizrd" → charizard); nothing at all shows the popular products (owner's UX review, P0 5).
        // Single cards too (2027-01-02): a card's name or number ("OP01-120") finds the card itself. They come after the products the
        // words found; with no product they are waited for, because then they are the answer.
        const cards = fetch(singlesSearchApi(key))
          .then((x) => (x.ok ? x.json() : null))
          .then((j: { hits?: OpenHit[] } | null) => singleRows(j?.hits ?? [], 3).map((c): Hit => ({ slug: c.href, href: c.href, name: c.name, set: c.sub, image: c.img, price: c.price ?? "", kind: "card" })))
          .catch((): Hit[] => []);
        const top = [...(d.sets ?? []), ...d.hits];
        setCard(d.card ?? null);
        if (d.hits.length && !d.card) {
          setHits(top);
          setCorrected(d.corrected ?? null);
          void cards.then((c) => c.length && latest.current === key && setHits([...top.slice(0, 6), ...c]));
        } else {
          // A number read as a set's ("SOR 012") keeps only that set's cards: another game can carry the same number.
          const ofSet = (d.sets ?? []).map((x: Hit) => x.name.toLowerCase());
          const c = (await cards).filter((x) => !d.card || ofSet.some((n: string) => x.set.toLowerCase().includes(n)));
          if (latest.current !== key) return;
          const some = top.length || c.length;
          setHits(some ? [...c, ...top] : d.popular ?? []);
          setCorrected(!some && d.popular?.length ? "" : null);
          if (c.length) setCard(null);
        }
        setOpen(true);
      } catch {}
    }, 250);
  }, [q]);
  const hrefOf = (h: Hit) => h.href ?? `/card/${h.slug}`;
  const listed = open && hits.length > 0;
  return (
    <form
      role="search"
      className="relative w-full"
      onSubmit={(e) => {
        e.preventDefault();
        if (active >= 0 && hits[active]) {
          router.push(hrefOf(hits[active]));
        } else {
          // A pasted store link goes to the "Is this a good price?" checker (lib/link-check.ts), in the fragment: one CDN copy.
        router.push(/^\s*(https?:\/\/|[a-z0-9-]+(\.[a-z0-9-]+)+\/)/i.test(q) ? `/tools/is-this-a-good-price#link=${encodeURIComponent(q.trim())}` : `/search?q=${encodeURIComponent(q.trim())}`);
        }
        setOpen(false);
      }}
    >
      <span className={`pointer-events-none absolute top-1/2 -translate-y-1/2 text-muted ${big ? "left-4" : "left-3"}`}>
        <Icon name="search" size={big ? 20 : 16} />
      </span>
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        onKeyDown={(e) => {
          if (!listed) return;
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setActive((a) => (a + 1) % hits.length);
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setActive((a) => (a <= 0 ? hits.length - 1 : a - 1));
          } else if (e.key === "Escape") {
            setOpen(false);
          }
        }}
        type="search"
        autoComplete="off"
        placeholder={placeholder ?? (size === "sm" ? "Search" : SITE.sealedOnly ? "Product, set or card number" : "Search any card or sealed product…")}
        aria-label={SITE.sealedOnly ? "Search by set, product or card number" : "Search cards"}
        role="combobox"
        aria-expanded={listed}
        aria-controls={`${id}-list`}
        aria-autocomplete="list"
        aria-activedescendant={active >= 0 ? `${id}-${active}` : undefined}
        className={`w-full rounded-lg bg-surface text-ink placeholder:text-muted focus:border-brand focus:outline-none ${big ? "border-2 border-brand/50 py-4 pl-12 pr-5 text-lg" : size === "sm" ? "border border-line h-11 pl-9 pr-3 text-base" : "border border-line py-2.5 pl-9 pr-3 text-base"}`}
        // 16px text on every size (mobile fixes 2026-12-02, DexCompare BUG-03): 14px inputs make iOS Safari zoom on focus and clip the entered text.
      />
      {listed && (
        // The header's box is only as wide as the squeezed header row (it was 87px on a phone and 141px on a laptop, so names were
        // cut to nothing). The header's panel is therefore not sized by the field: a sheet under the header on phones, a 28rem panel on lg.
        <ul id={`${id}-list`} role="listbox" className={size === "sm" ? "fixed inset-x-3 top-[calc(var(--hdr)+4px)] z-50 max-h-[70vh] overflow-auto rounded-2xl border border-line bg-surface p-1 text-left shadow-lift lg:absolute lg:inset-x-auto lg:right-0 lg:top-auto lg:mt-2 lg:max-h-96 lg:w-[28rem]" : "absolute left-0 right-0 z-50 mt-2 max-h-96 overflow-auto rounded-2xl border border-line bg-surface p-1 text-left shadow-lift"}>
          {card && (
            <li role="presentation" className="px-3 pb-1 pt-2 text-xs text-muted">
              <b className="text-ink">{card}</b> is a card from:
            </li>
          )}
          {corrected != null && (
            <li role="presentation" className="px-3 pb-1 pt-2 text-xs text-muted">
              {corrected ? <>Showing results for <b className="text-ink">{corrected}</b></> : <>No match for “{q.trim()}”. Popular right now:</>}
            </li>
          )}
          {hits.map((h, i) => (
            <li key={h.href ?? h.slug} id={`${id}-${i}`} role="option" aria-selected={i === active}>
              <a href={hrefOf(h)} className={`flex items-center gap-3 rounded-xl px-3 py-2 hover:bg-raised ${i === active ? "bg-raised" : ""}`} onMouseEnter={() => setActive(i)}>
                {h.image ? <img src={h.image} alt={h.name} width={32} height={44} className="h-11 w-8 rounded object-contain" loading="lazy" /> : h.kind === "set" ? (
                  <span className="flex h-11 w-8 shrink-0 items-center justify-center text-brand"><Icon name="grid" size={20} /></span>
                ) : <span className="h-11 w-8" />}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-ink">{h.name}</span>
                  <span className="block truncate text-xs text-muted">{h.set}</span>
                </span>
                <span className="tabular text-sm font-semibold text-brand">{h.price}</span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </form>
  );
}
