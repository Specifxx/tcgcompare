import type { Metadata } from "next";
import Link from "@/components/Link";
import { SITE } from "@/site.config";
import { IG_GAMES, igItems, tagged } from "@/lib/instagram-bio";

// The Instagram link-in-bio page (owner, 2026-11-29: @riftcompare became @tcgprices.app, one account for every card
// game). The daily reel ends on "Link in bio" and its caption names tcgprices.app/ig, so this page opens on what the
// reel was about: the season's deals, then each game's hub. Every link stays on this site and carries
// utm_source=instagram&utm_medium=social&utm_campaign=bio and its own utm_content. No data read, no price (prices live
// on the pages it links), noindex: it is a menu for one profile, not a page for search.
export const revalidate = 21600;

export const metadata: Metadata = {
  title: `${SITE.name} on Instagram`,
  description: "Today's trading card deals, pre-orders and price checks for every game, from TCG Prices.",
  alternates: { canonical: "/ig" },
  robots: { index: false, follow: true },
};

const row = "flex items-center gap-4 rounded-xl border bg-surface p-4 transition hover:border-brand";

export default function InstagramPage() {
  const day = new Date(Date.now() + 11 * 3600000).toISOString().slice(0, 10);
  return (
    <div className="mx-auto max-w-md px-4 pb-16 pt-6">
      <div className="text-center">
        <p className="text-xs font-semibold uppercase tracking-wide text-brand">From our Instagram</p>
        <h1 className="mt-2 text-3xl font-extrabold leading-tight text-ink">Every card store, one price list</h1>
        <p className="mt-2 text-muted">We check store prices every day and list the cheapest first. Free, no sign-up.</p>
      </div>
      <ul className="mt-6 grid gap-3">
        {igItems(day).map((l) => (
          <li key={l.slot}>
            <Link href={tagged(l.href, l.slot)} className={`${row} ${l.hot ? "border-brand" : ""}`}>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold text-ink">{l.title}</span>
                <span className="block text-sm text-muted">{l.what}</span>
              </span>
              <span aria-hidden className="text-muted">→</span>
            </Link>
          </li>
        ))}
      </ul>
      <h2 className="mt-8 text-sm font-semibold uppercase tracking-wide text-muted">Prices by game</h2>
      <ul className="mt-3 grid grid-cols-2 gap-3">
        {IG_GAMES.map((g) => (
          <li key={g.slot}>
            <Link href={tagged(`/games/${g.slug}`, g.slot)} className={`${row} justify-center text-center font-semibold text-ink`}>{g.title}</Link>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-center text-sm"><Link className="link" href={tagged("/games", "allgames")}>Every game →</Link></p>
      <p className="mt-6 text-center"><a className="link" href={SITE.discordInvite} rel="noopener">Join the Discord</a></p>
      <p className="mt-8 text-center text-xs text-muted">Some store links earn us a commission; it never changes the order.</p>
    </div>
  );
}
