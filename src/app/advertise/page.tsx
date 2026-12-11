import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SITE } from "@/site.config";
import { canon, SITE_URL } from "@/lib/site";
import { AdvertiseKit } from "@/components/advertise/AdvertiseKit";
import { SpotlightSignup } from "@/components/advertise/SpotlightSignup";
import { adSiteForOrigin } from "@/lib/advertise/packages";

// ADVERTISE WITH US (owner, 2026-12-07): the companies' page. Static copy and numbers; the forms talk to
// RiftCompare's shared service, which holds the orders and the Stripe checkout. DECISIONS.md, "Advertise with us".
export const revalidate = 86400;

const site = adSiteForOrigin(`https://${SITE.domain}`);
const TITLE = `Advertise on ${SITE.name}: reach ${SITE.gameShort} buyers`;
const DESCRIPTION = `Put your shop, product or event in front of people comparing ${SITE.gameShort} prices on ${SITE.name}. Bronze, Silver and Gold ad packages at fixed prices, reviewed before they run, paid by card through Stripe.`;

export const metadata: Metadata = {
  ...canon("/advertise"),
  title: { absolute: TITLE },
  description: DESCRIPTION,
};

export default function AdvertisePage() {
  if (!site) notFound();
  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-10">
      <AdvertiseKit site={site.key} contactEmail={SITE.supportEmail} origin={SITE_URL} />
      {/* The Store spotlight for card shops we list (owner, 2026-12-11: free listing + paid Spotlight). */}
      <div className="adv" style={{ ["--adv-accent" as string]: site.accent }}>
        <SpotlightSignup contactEmail={SITE.supportEmail} />
      </div>
    </div>
  );
}
