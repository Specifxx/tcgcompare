// Which engines a page asks to list it (DECISIONS.md, 2026-12-22, "Held back from Google is not held back from everyone").
//
// `robots: noindex` speaks to every engine at once: Google, but also Bing (Copilot), ChatGPT's own search index, Brave (Claude) and
// Perplexity. Most of our gates exist for Google alone (its rules on scaled pages, and two of our own hosts competing for one
// product), so a page they hold back says noindex to Googlebot by name and stays open to the rest. Google obeys the strictest rule
// that names it, so nothing changes there. A page with nothing of its own to say is still for "nobody".
import type { Metadata } from "next";

export type Listing = "everyone" | "not-google" | "nobody";

/** The page's robots tag, to spread into its metadata. For "everyone" there is no key at all: even `robots: undefined` would drop the
 *  site's own tag (app/layout.tsx: large image previews and full snippets in Google). */
export function robotsFor(listing: Listing): Pick<Metadata, "robots"> {
  if (listing === "everyone") return {};
  if (listing === "nobody") return { robots: { index: false, follow: true } };
  // "none" is Google's own word for noindex, nofollow, and it is written that way on purpose (2027-01-01): Brave, whose search answers for
  // Claude, finds pages through its browser and drops any page whose <head> holds the letters "noindex", whoever they are addressed to
  // (brave/web-discovery-project, "no-index check"). So never spell it out here. DECISIONS.md, 2027-01-01.
  return { robots: { index: true, follow: true, googleBot: "none" } };
}
