import { TitleAds } from "@/components/TitleAds";
import type { Metadata } from "next";
import { canon, SITE_URL } from "@/lib/site";
import { ShareLinkTool } from "@/components/ShareLinkTool";

// Share a price check, not a bare TCGplayer link (lib/link-wrap.ts, DECISIONS.md 2026-12-18). The copy and FAQ are in the server
// HTML; the tool is a client island. No data read at render.
export const revalidate = 86400;

export const metadata: Metadata = {
  title: "Share a card link with every price beside it",
  description: "Paste a TCGplayer, eBay or Amazon link and get a short link that opens every store's price for that product. Free, no account.",
  ...canon("/tools/share-link"),
};

const FAQ = [
  { q: "What does the short link open?", a: "Our price comparison for that product: every store we read, TCGplayer and eBay side by side, in the visitor's own country. If we don't compare that exact product yet, it opens our search for it." },
  { q: "Why not just share the TCGplayer link?", a: "A friend sees one seller's price. With this link they see every store's price and pick the cheapest, and the link stays short and readable in a chat." },
  { q: "Do you earn from it?", a: "If someone buys through a store, eBay or TCGplayer link on our page, we may earn a commission at no extra cost to them. Say so when you share it, for example with “#ad” or “price comparison link”." },
  { q: "Do I get anything for sharing?", a: "Giveaway points go to members whose own invite link brings a friend who joins (see the giveaway page). Points never count clicks on a store, eBay or TCGplayer link." },
  { q: "Can I post it anywhere?", a: "Share it where it helps: with friends, in groups you belong to, under your own posts. Please don't spam subreddits, servers or comments with it; communities ban links that are posted for their own sake." },
];

export default function Page() {
  const ld = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQ.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };
  return (
    <div className="max-w-3xl">
      <h1 className="page-h1">Share a link with every price beside it</h1>
      <p className="mt-2 text-muted">Paste a TCGplayer, eBay or Amazon product link. You get a short link that opens every store&apos;s price for that product, so whoever you send it to can pick the cheapest.</p>
      <TitleAds />
      <ShareLinkTool origin={SITE_URL} />
      <h2 className="sec-h2 mt-10">Questions</h2>
      <dl className="mt-3 space-y-4">
        {FAQ.map((f) => (
          <div key={f.q}>
            <dt className="font-semibold">{f.q}</dt>
            <dd className="mt-1 text-muted">{f.a}</dd>
          </div>
        ))}
      </dl>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
    </div>
  );
}
