import type { Metadata } from "next";
import { VaultView } from "@/components/vault/VaultView";
import { VaultSyncBadge } from "@/components/vault/VaultAccount";
import { VaultWrappedLink } from "@/components/vault/VaultWrapped";
import { WatchesView } from "@/components/premium/WatchesView";
import { SITE } from "@/site.config";

// MY COLLECTION (competitor scan, 2026-11-08; src/lib/vault.ts). The list lives in the visitor's browser (and, signed in, with
// their account through the browser: lib/vault-sync.ts), so this page is the same static shell for everyone: no session, no
// database, nothing cached per user.
export const dynamic = "force-static";

export const metadata: Metadata = {
  title: "My collection",
  description: `Track your card collection, singles and sealed, every game: what it is worth today and what it has made against what you paid. Free, nothing to install.`,
  // Personal page: never indexed, never in the sitemap. Not disallowed in robots.txt, so Google can see the noindex.
  robots: { index: false, follow: false },
  alternates: { canonical: "/collection" },
  // Added to an iPhone's home screen from here, it opens full screen under the site's own name (app manifest: src/app/manifest.ts).
  appleWebApp: { capable: true, title: SITE.shortName, statusBarStyle: "black-translucent" },
};

export default function CollectionPage() {
  return (
    <div className="mx-auto w-full max-w-3xl py-6 sm:py-10">
      <h1 className="text-2xl font-bold sm:text-3xl">My collection</h1>
      <p className="mt-2 text-sm opacity-75">Cards and sealed, every game: what it is worth today, and what it has made against what you paid.</p>
      <p className="mt-2">
        <VaultSyncBadge />
      </p>
      <nav aria-label="My cards" className="mt-4 flex gap-2 text-sm font-semibold">
        <a href="/collection" aria-current="page" className="chip">My collection</a>
        <a href="#watched" className="chip">My watched cards</a>
      </nav>
      {/* Collector 2026 Wrapped (owner, 2026-12-14): shown only from 18 Dec to 5 Jan, with something in the collection. */}
      <VaultWrappedLink />
      <VaultView />
      {/* My watched cards (Discord #feedback, 2026-11-26: "Need the My watched cards section on the app"): the same list as /watches, on the
          page the phone bar's Collection tab opens, so it is one tap from the app. Browser-only, like the collection. */}
      <section id="watched" className="mt-10 scroll-mt-20">
        <h2 className="text-xl font-bold">My watched cards</h2>
        <p className="mt-1 mb-4 text-sm opacity-75">Every price alert and back-in-stock watch you have set, with the lowest in-stock price now.</p>
        <WatchesView />
      </section>
    </div>
  );
}
