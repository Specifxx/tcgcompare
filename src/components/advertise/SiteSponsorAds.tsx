import { SITE } from "@/site.config";
import { adSiteForOrigin } from "@/lib/advertise/packages";
import { SponsorAds } from "./SponsorAds";

// The advertisers' box for this site (DECISIONS.md, "Advertise with us"): which site it is comes from the
// site's own domain, so the engine names no game. A site that sells no advertising draws nothing.
export function SiteSponsorAds() {
  const site = adSiteForOrigin(`https://${SITE.domain}`);
  return site ? <SponsorAds site={site.key} /> : null;
}
