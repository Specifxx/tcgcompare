import { TitleAds } from "@/components/TitleAds";
import type { Metadata } from "next";
import { SITE } from "@/site.config";
import { canon } from "@/lib/site";
import { Fees } from "./Fees";

export const revalidate = 86400;
export const metadata: Metadata = {
  title: { absolute: "TCG Selling Fee Calculator: TCGplayer vs eBay" },
  description: `What you keep selling a ${SITE.game} card: TCGplayer takes 10.75% + 2.5% processing + $0.30, eBay 13.25% + $0.40. Enter a price, see both. Free.`,
  ...canon("/tools/selling-fees"),
};

export default function Page() {
  return (
    <div className="max-w-3xl">
      <h1 className="page-h1">Selling fee calculator</h1>
      <p className="mt-2 text-muted">Estimates for a US seller using standard rates. Your actual fees depend on your seller level, store category and promotions, so check the marketplace&apos;s own fee page before relying on them.</p>
      <TitleAds />
      <Fees />
      <h2 className="sec-h2 mt-8">The rates used</h2>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted">
        <li>TCGplayer: 10.75% marketplace commission, plus 2.5% and $0.30 payment processing, on the sale price and shipping charged.</li>
        <li>eBay (Collectible Card Games): 13.25% final value fee on the total including shipping, up to $7,500, plus $0.40 an order.</li>
        <li>US seller, standard rates, as of October 2026. Seller level, store subscriptions and promotions change them.</li>
      </ul>
    </div>
  );
}
