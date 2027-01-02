import { CHROME_EXTENSION_URL } from "@/lib/extension";
import { SITE } from "@/site.config";

export const SITE_HOST = SITE.apexHost ? SITE.domain : `www.${SITE.domain}`;
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || `https://${SITE_HOST}`).replace(/\/$/, "");
/** The Organization's sameAs (AEO, 2026-12-08): only profiles that carry THIS site's own name. Our Instagram is @riftcompare and the
 *  Discord is the whole family's, so the footer links them but they are not listed here: they told Google that TCG Prices is RiftCompare
 *  (2027-01-02). */
export const SAME_AS: string[] = [SITE.trustpilot, CHROME_EXTENSION_URL].filter((u): u is string => !!u);
/** What people type for this site, for the home page's WebSite and Organization data: Google's site-name guide asks for it. */
export const ALSO_KNOWN_AS = [SITE.name.replace(/\s+/g, ""), SITE.domain];

export const abs = (p: string) => `${SITE_URL}${p.startsWith("/") ? p : `/${p}`}`;

/** The site's share image (src/app/opengraph-image.jpg). A page that sets
 *  its own `openGraph` loses the root file's og:image, so every page names it
 *  again: without it Reddit, Discord and iMessage show no thumbnail. */
export const SHARE_IMAGE = { url: "/opengraph-image.jpg", width: 2400, height: 1260, alt: `${SITE.name}: compare ${SITE.gameShort} sealed prices across stores: booster boxes, packs, cases and decks` };

/** The model-kit section's own share image (SITE.kits.shareImage), else the site's. */
export const KITS_SHARE_IMAGE = SITE.kits?.shareImage ? { width: 2400, height: 1260, ...SITE.kits.shareImage } : SHARE_IMAGE;

/** Self-canonical plus a matching og:url (the layout sets no og:url, so a
 *  page without this would share the homepage's) and the share image. */
export const canon = (path: string, image: { url: string; alt: string } = SHARE_IMAGE) => ({
  alternates: { canonical: path },
  openGraph: { type: "website" as const, siteName: SITE.name, url: path, images: [image] },
  twitter: { card: "summary_large_image" as const, images: [image] },
});
