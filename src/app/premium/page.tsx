import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { SitePlans } from "@/components/premium/SitePlans";
import { planPhotos } from "@/lib/plan-photos";
import { PREMIUM_PRICE_LINE } from "@/lib/premium-member";
import { SITE_URL } from "@/lib/site";
import { SITE } from "@/site.config";

// Premium (owner, 2026-12-25: Bronze, Silver, Gold and Diamond, one page of plans; DECISIONS.md). Static; the browser asks the shared
// Premium service who is signed in. Every price, the cheapest row and the deals stay free, and Premium never hides a price row or a
// buy button. Only what really ships is listed (lib/plan-config.ts).
const DESCRIPTION = `Premium for ${SITE.name}: up to 200 price alerts, a watch list on every device, and Gold tools that show what is selling out and which prices are moving. ${PREMIUM_PRICE_LINE}. Comparing prices stays free.`;
export const metadata: Metadata = {
  title: `${SITE.name} Premium: Silver, Gold and Diamond plans`,
  description: DESCRIPTION,
  alternates: { canonical: `${SITE_URL}/premium` },
};

export default function PremiumPage() {
  return (
    <>
      <Breadcrumbs items={[{ name: "Premium" }]} />
      <div className="mt-4">
        <SitePlans photos={planPhotos()} />
      </div>
      <p className="mx-auto mt-6 max-w-2xl text-center text-sm text-muted">
        Free for everyone: price alerts and the weekly biggest-drops email. Premium does not change which stores are shown or in what order. One
        account for all our price comparison sites. Questions?{" "}
        <a href={`mailto:${SITE.supportEmail}`} className="underline">{SITE.supportEmail}</a>
      </p>
    </>
  );
}
