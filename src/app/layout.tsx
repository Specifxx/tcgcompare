import { CLICK_BAR_SCRIPT } from "@/lib/click-bar";
import { SiteSponsorAds } from "@/components/advertise/SiteSponsorAds";
import { KEEP_PAGE_SCRIPT } from "@/lib/keep-page";
import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { SiteAnalytics } from "@/components/SiteAnalytics";
import "./globals.css";
import "@/components/plans/plans.css";
import "@/components/plans/member.css";
// The cart list's styles (components/cart): imported here, never from a component, so node tests can load them.
import "@/components/cart/cart.css";
import "@/components/cart/cart-drawer.css";
import "@/components/vault/vault.css";
import "@/components/site-reviews/site-reviews.css";
// The site's own look on top of the shared one (src/content/site.css; empty on a site that needs none).
import "@/content/site.css";
import { SITE } from "@/site.config";
import { SITE_URL } from "@/lib/site";
import { THEME_BOOT_SCRIPT, TH1_IN } from "@/lib/theme";
import { Neo } from "@/components/Neo";
import { CHRISTMAS_FESTIVE_LAYER, SEASON_BOOT_SCRIPT } from "@/lib/season";
import { Header } from "@/components/Header";
import { GameBar } from "@/components/GameBar";
import { Footer } from "@/components/Footer";
import { PreorderStrip } from "@/components/PreorderStrip";
import { HolidayStrip } from "@/components/HolidayStrip";
import { holidayNav, offerBarSeason } from "@/lib/holiday-nav";
import { PrefsProvider } from "@/components/ClientPrefs";
import { QuickView } from "@/components/QuickView";
import { RateCard } from "@/components/site-reviews/RateCard";
import { SignInCorner } from "@/components/account/SignInCorner";
import { BuyClickTracker } from "@/components/BuyClickTracker";
import { ReturnNudge } from "@/components/ReturnNudge";
import { LeaveNudge } from "@/components/LeaveNudge";
import { AiReferralTracker } from "@/components/AiReferralTracker";
import { ShareArrival } from "@/components/ShareArrival";
import { EmbedArrival } from "@/components/EmbedArrival";
import { DockAds } from "@/components/DockAds";
import { Takeover } from "@/components/Takeover";
import { SuggestedForYou } from "@/components/SuggestedForYou";
import { GutterAds } from "@/components/GutterAds";
import { PhoneTcgProvider, PhoneTopAd } from "@/components/PhoneTcgAds";
import { BottomNav } from "@/components/BottomNav";
import { NavBoost } from "@/components/NavBoost";
import { AskSheet } from "@/components/AskSheet";
import { adSearch, cardAds, sealedRailAds } from "@/lib/card-ads";
import { ReturnBeacon } from "@/components/ReturnBeacon";
import { VisitSignals } from "@/components/VisitSignals";
import { XpRoot, XpSeen, XpSeenIf } from "@/components/Xp";
import { XP_BOOT_SCRIPT } from "@/lib/xp";
import { BX_BOOT_SCRIPT } from "@/lib/bx-boot";
import { BxTracker } from "@/components/BxTracker";
import { SinceLastVisit } from "@/components/SinceLastVisit";
import { SiteBanner } from "@/components/SiteBanner";
import { ImageFallback } from "@/components/ImageFallback";
import { PartnerRef } from "@/components/PartnerRef";

// Type (owner, 2026-11-28: "it looks extremely vibe coded … maybe it's the font"): Archivo for every word, a sturdy grotesque
// cut for print and retail, set a touch wide in headings, and IBM Plex Mono for every figure, so prices read like a ledger.
// Geist (Vercel's face, on every template) is gone. Both bundled (OFL, src/app/fonts/*-OFL.txt): no font request at build or at
// runtime. Display is optional, not swap: the faces are preloaded, so a warm visit renders in them from the first paint, and a
// slow first visit keeps the size-adjusted fallback for that page instead of re-wrapping every line when the font lands (MTG
// Compare measured CLS 0.209 with swap). --font-display stays a name for the same face, so headings and old class names work.
const display = localFont({
  src: [{ path: "./fonts/Archivo-Variable.woff2", weight: "100 900", style: "normal" }],
  variable: "--font-display",
  display: "optional",
});
const sans = localFont({
  src: [{ path: "./fonts/Archivo-Variable.woff2", weight: "100 900", style: "normal" }],
  variable: "--font-sans",
  display: "optional",
});
const mono = localFont({
  src: [
    { path: "./fonts/IBMPlexMono-400.woff2", weight: "400", style: "normal" },
    { path: "./fonts/IBMPlexMono-500.woff2", weight: "500", style: "normal" },
    { path: "./fonts/IBMPlexMono-600.woff2", weight: "600", style: "normal" },
    { path: "./fonts/IBMPlexMono-700.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-mono",
  display: "optional",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: `${SITE.name} — ${SITE.tagline}`, template: `%s | ${SITE.name}` },
  description: SITE.description,
  keywords: SITE.keywords,
  applicationName: SITE.name,
  openGraph: { type: "website", siteName: SITE.name, url: "/" },
  twitter: { card: "summary_large_image" },
  alternates: { canonical: "/", types: { "application/rss+xml": "/feed.xml" } },
  // Large image previews and full snippets in Google (Search, Discover, Images), as RiftCompare does.
  // A page that sets its own `robots` (noindex) replaces this whole object.
  robots: { googleBot: { "max-image-preview": "large", "max-snippet": -1 } },
  verification: {
    google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || undefined,
    other: process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION ? { "msvalidate.01": process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION } : undefined,
  },
};

// Dark by default (lib/theme.ts); the browser bar follows the default, not a saved light choice.
export const viewport: Viewport = { themeColor: "#0f1013", colorScheme: "dark light" };

const ADSENSE = process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  // The side rails' sealed tiles, most popular first: the rails and the phone TCGplayer strip (PhoneTcgAds) read the same list.
  const railTiles = sealedRailAds(14);
  return (
    // The boot scripts stamp data-theme and data-season on this element before React hydrates; React must not report that.
    <html lang="en" className={`${display.variable} ${sans.variable} ${mono.variable}`} data-festive={CHRISTMAS_FESTIVE_LAYER ? "on" : undefined} suppressHydrationWarning>
      <head>
        {/* A script file that fails to load never blanks the page (lib/keep-page.ts): first, so it hears every failure. */}
        <script dangerouslySetInnerHTML={{ __html: KEEP_PAGE_SCRIPT }} />
        {/* Address-bar search: lets a browser add this site as a search engine (lib/opensearch.ts). */}
        <link rel="search" type="application/opensearchdescription+xml" title="TCG Prices" href="/opensearch.xml" />
        {/* A thin bar from a click on a link to the next page (lib/click-bar.ts). */}
        <script dangerouslySetInnerHTML={{ __html: CLICK_BAR_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: SEASON_BOOT_SCRIPT }} />
        {/* The test kit (lib/xp.ts): each live test's coin, and the CSS that draws the visitor's arm, before first paint. */}
        <script dangerouslySetInnerHTML={{ __html: XP_BOOT_SCRIPT }} />
        {/* Theme (lib/theme.ts): the saved choice, else th1's arm, else light. After the kit's script, which marks data-xp-th1. */}
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT_SCRIPT }} />
        {/* Boxes and cases programme holdout (lib/bx-boot.ts): 80% on, 20% hold, from 22 Dec; `bx-only` blocks hide for the hold. */}
        <script dangerouslySetInnerHTML={{ __html: BX_BOOT_SCRIPT }} />
        <link rel="preconnect" href="https://tcgplayer-cdn.tcgplayer.com" />
        {/* Impact's verifier reads the tag exactly as it issues it: `value`, not `content`. */}
        {SITE.impactSiteVerification && <meta name="impact-site-verification" {...{ value: SITE.impactSiteVerification }} />}
        {/* Trustpilot's one-time domain check for the business profile (owner, 2026-11-26). Harmless once verified. */}
        <meta name="trustpilot-one-time-domain-verification-id" content="0956e35c-e796-4331-985d-8c2a0f7387f2" />
        {ADSENSE && <script async src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE}`} crossOrigin="anonymous" />}
      </head>
      <body className="flex min-h-screen flex-col font-sans">
        {/* wt1, the winter look (lib/xp.ts): a light snowfall in the top band, shown only with data-xp-wt1="on" (globals.css). */}
        <div className="wt-snow" aria-hidden="true">
          <i />
          <i />
        </div>
        <PartnerRef />
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-surface focus:px-4 focus:py-2">
          Skip to content
        </a>
        <Neo />
        {/* Clicks that feel instant on the real URLs: intent prefetch, the main tabs warmed when idle, a line of light on tap. */}
        <NavBoost warm={["/", "/sealed", "/sets", "/games", "/tools/deal-finder"]} />
        <PrefsProvider>
          <Header />
          <GameBar />
          {/* ONE line under the header at most (the minimal look, 2026-11-13: two promo bars sat above every headline): the sale's
              in season, else the open pre-order's. The other keeps its link on every page in the header's Deals menu (lib/nav.ts). */}
          {holidayNav() || offerBarSeason() ? <HolidayStrip /> : <PreorderStrip />}
          {/* ONE navigation since 2026-11-13 (owner: "we're making things too complicated"): the header. The sidebar that repeated
              its menus down the left of every desktop page is gone; the page is one centred column (tailwind.config.ts max-w-page). */}
          {/* Retention lever 2 (2026-11-18): a returning visitor's first page of a day, only when something they looked at is cheaper. */}
          {SITE.priceAlerts && <SinceLastVisit wrap="page" />}
          <main id="main" className="relative min-h-[100svh] min-w-0 flex-1">
            <PhoneTcgProvider tiles={railTiles.tcgplayer}>
              {/* Phones: the TCGplayer strip at the top, in the first screen (owner, 2026-12-10; PhoneTcgAds.tsx PhoneTopAd). */}
              <div className="page py-6"><PhoneTopAd allUrl={adSearch().tcgplayerUrl} />{children}<SiteBanner {...adSearch()} /></div>
            </PhoneTcgProvider>
            {/* The side rails (owner, 2026-12-06): two labelled TCGplayer tiles on each side of a wide window, from 1440px. */}
            <GutterAds ads={railTiles} search={adSearch()} sides="both" />
          </main>
          {/* Advertisers' box (owner, 2026-12-07): approved company ads, drawn in the browser; nothing while there are none. */}
          <SiteSponsorAds />
          <Footer />
          <QuickView />
          {/* Rate us (owner, 2026-11-03): the corner card, asking only after real use; RiftCompare keeps the ratings. */}
          <RateCard />
          {/* The phone dock (the side rails are gone, owner 2026-11-13): eBay and TCGplayer tiles along the foot of a narrow screen, after a scroll. */}
          <DockAds ads={cardAds({ limit: 10 })} />
          {/* The takeover test (owner, 2026-12-12; lib/takeover.ts): eBay + TCGplayer pop-up, 12-17 Dec, off switches there. */}
          <Takeover />
          {/* "Suggested for you" (owner, 2026-12-27): browser only, never on the landing page, never Premium (lib/suggest-panel.ts). */}
          <SuggestedForYou />
          {(SITE.bottomNav ?? "off") !== "off" && <BottomNav mode={SITE.bottomNav ?? "off"} />}
          {SITE.ask && <AskSheet games={(SITE.lines ?? []).map((l) => ({ slug: l.slug, short: l.short, name: l.name }))} />}
        </PrefsProvider>
        <SiteAnalytics />
        <BuyClickTracker />
        <ReturnNudge />
        <SignInCorner />
        <LeaveNudge />
        <AiReferralTracker />
        <ShareArrival />
        <EmbedArrival />
        <ReturnBeacon />
        <VisitSignals products={["card"]} />
        <BxTracker />
        <XpRoot />
        <XpSeen id="wt1" deep />
        {/* th1, the default theme: only browsers that met it with no saved theme (lib/theme.ts). */}
        <XpSeen id="th1" deep gate={TH1_IN} />
        <XpSeenIf id="v1" />
        <ImageFallback />
      </body>
    </html>
  );
}
