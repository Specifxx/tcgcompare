// The boxes and cases programme's case line (W2, plan 2026-12-18; DECISIONS.md): one quiet line under a booster box's price
// table naming the same set's case at TCGplayer, "Case of 6: US$X at TCGplayer (≈ US$Y a box) · Ad", or the case's name when
// its title states no count (lib/sealed-rank.ts caseCount: a count is never guessed). Server HTML, `bx-only` (the 20% holdout
// never sees it) and shown from CASE_LINE_FROM only. A tracked /go link (BuyClickTracker reads data-ad and data-tier); never
// "the cheapest", never in JSON-LD, an alert or a feed. Height is fixed so nothing below it moves.
import { caseMaths } from "@/lib/sealed-rank";
import { perBoxCents } from "@/lib/case-boxes";
import { goHref } from "@/lib/affiliate";
import { money } from "@/lib/format";
import { shortName } from "@/lib/names";

export const CASE_LINE_FROM = "2027-01-02T00:00:00Z";

export function caseLineOn(now: number = Date.now()): boolean {
  return now >= Date.parse(CASE_LINE_FROM);
}

export interface CaseLineInput {
  box: { priceCents: number | null };
  kase: { id: number; name: string; tcgUrl: string; priceCents: number | null; /** from lib/case-boxes.ts when the title states no count */ boxes?: number | null };
}

/** The line's words, or null without a TCGplayer page and a market price for the case. Pure. */
export function caseLineText(i: CaseLineInput): { label: string; price: string; perBox: string | null } | null {
  if (!i.kase.tcgUrl) return null;
  const m = caseMaths({ priceCents: i.box.priceCents }, { priceCents: i.kase.priceCents, title: i.kase.name });
  if (!m) return null;
  const count = m.count ?? i.kase.boxes ?? null;
  return {
    label: count ? `Case of ${count}` : shortName(i.kase.name),
    price: money(m.casePriceCents, "USD"),
    perBox: count ? money(perBoxCents(m.casePriceCents, count), "USD") : null,
  };
}

export function CaseLine({ input, now }: { input: CaseLineInput; now?: number }) {
  if (!caseLineOn(now)) return null;
  const t = caseLineText(input);
  if (!t) return null;
  return (
    <p className="bx-only mt-2 flex h-6 items-center gap-1 overflow-hidden whitespace-nowrap text-sm" data-ad="case-line" data-tier="case">
      <a
        href={goHref({ url: input.kase.tcgUrl, source: "tcgplayer", market: "US" }, input.kase.id, "card_case_line")}
        rel="sponsored nofollow noopener"
        target="_blank"
        className="min-w-0 truncate hover:underline"
      >
        <span className="font-semibold">{t.label}</span>: {t.price} at TCGplayer{t.perBox ? <span className="text-muted"> (≈ {t.perBox} a box)</span> : null}
      </a>
      <span className="ad-pill ml-1 shrink-0">Ad</span>
    </p>
  );
}
