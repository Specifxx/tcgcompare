import type { Metadata } from "next";
import { SITE } from "@/site.config";
import { canon } from "@/lib/site";
import { money } from "@/lib/format";
import { keepCents } from "@/lib/selling-fees";
import { Fees } from "./Fees";

export const revalidate = 86400;

// The worked answers are computed from the same rates as the calculator, so the page states what a
// seller keeps in plain HTML before any script runs (and the snippet can say it).
const EXAMPLES = [2500, 10000, 50000];
const SHIP = 100;

export const metadata: Metadata = {
  title: "Sell on TCGplayer or eBay? What you keep after fees",
  description: `Which keeps more when you sell sealed ${SITE.game} product or a card: TCGplayer or eBay? On a ${money(EXAMPLES[0])} sale with ${money(SHIP)} shipping you keep ${money(keepCents(EXAMPLES[0], SHIP).tcgplayer)} on TCGplayer and ${money(keepCents(EXAMPLES[0], SHIP).ebay)} on eBay. Free calculator.`,
  ...canon("/tools/selling-fees"),
};

export default function Page() {
  return (
    <div className="max-w-3xl">
      <h1 className="font-display text-3xl font-black">Sell on TCGplayer or eBay? What you keep after fees</h1>
      <p className="mt-2 text-muted">Estimates for a US seller using standard rates. Your actual fees depend on your seller level, store category and promotions, so check the marketplace&apos;s own fee page before relying on them.</p>
      <Fees />
      <h2 className="mt-8 font-display text-xl font-black">Which keeps more?</h2>
      <p className="mt-2 text-muted">With {money(SHIP)} shipping charged, before your own postage cost:</p>
      <ul className="mt-2 space-y-1 text-sm">
        {EXAMPLES.map((p) => {
          const k = keepCents(p, SHIP);
          const better = k.tcgplayer === k.ebay ? "the same on both" : k.tcgplayer > k.ebay ? "more on TCGplayer" : "more on eBay";
          return (
            <li key={p}>
              A {money(p)} sale: you keep <strong>{money(k.tcgplayer)}</strong> on TCGplayer and <strong>{money(k.ebay)}</strong> on eBay ({better}, by {money(Math.abs(k.tcgplayer - k.ebay))}).
            </li>
          );
        })}
      </ul>
      <p className="mt-3 text-sm text-muted">eBay charges its fee on the shipping you charge as well, and TCGplayer does too, so a high shipping charge costs you on both. Is it worth selling at all? Compare the net with a store&apos;s buylist or the market price on the product page first.</p>
    </div>
  );
}
