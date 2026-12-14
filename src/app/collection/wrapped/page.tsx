import type { Metadata } from "next";
import { VaultWrapped } from "@/components/vault/VaultWrapped";

// COLLECTOR 2026 WRAPPED (owner, 2026-12-14; lib/wrapped-card.ts). Like /collection, the same static shell for everyone: the
// collection lives in the visitor's browser and the card is drawn there. Personal: never indexed, never in the sitemap. Outside
// 18 Dec to 5 Jan the page says so; it never 404s.
export const dynamic = "force-static";

export const metadata: Metadata = {
  title: "Your 2026 collector Wrapped",
  description: "Your 2026 collection in one picture: what it is worth, your top card, your favourite game and the kind of collector you were. Free, nothing to install.",
  robots: { index: false, follow: false },
  alternates: { canonical: "/collection/wrapped" },
};

export default function WrappedPage() {
  return (
    <div className="mx-auto w-full max-w-3xl py-6 sm:py-10">
      <h1 className="text-2xl font-bold sm:text-3xl">Your 2026 collector Wrapped</h1>
      <p className="mt-2 text-sm opacity-75">Your collector year in one picture, made from your own collection. Share it to your story, Discord or Reddit.</p>
      <VaultWrapped />
    </div>
  );
}
