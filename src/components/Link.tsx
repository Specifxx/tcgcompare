import NextLink from "next/link";
import type { ComponentProps } from "react";

// next/link with prefetching OFF by default (cost; MTG Compare and Rift Compare
// did the same). In production a <Link> to an ISR page prefetches that page's
// whole RSC payload as soon as it scrolls into view, and a target nobody has
// opened since the release renders and writes to the ISR cache on the prefetch
// alone. A set page shows hundreds of card tiles. A click still navigates
// client-side. Pass prefetch explicitly to opt one link back in.
//
// A few /singles paths are not pages: the open card API and the TCGplayer redirect (route handlers), and the old singles app's
// about, privacy and terms, which 301 to this site's own (next.config.js). A client-side navigation there would ask the router for
// an RSC payload; links to them are a plain <a>, a full page load. The scanner and the sell desk were the old app's until
// 2026-12-08 and are this app's own pages now. tests/link-zones.test.ts.
export const isOtherZone = (href: unknown) => typeof href === "string" && /^\/singles\/(about|privacy|terms|api|out|sitemap\.xml|sitemaps)(?:[/?#]|$)/.test(href);

export default function Link({ prefetch = false, ...props }: ComponentProps<typeof NextLink>) {
  if (isOtherZone(props.href)) {
    const { href, replace, scroll, shallow, passHref, legacyBehavior, locale, ...rest } = props as ComponentProps<typeof NextLink> & { href: string };
    // eslint-disable-next-line @next/next/no-html-link-for-pages
    return <a href={href} {...(rest as ComponentProps<"a">)} />;
  }
  return <NextLink prefetch={prefetch} {...props} />;
}
