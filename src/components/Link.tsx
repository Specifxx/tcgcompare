import NextLink from "next/link";
import type { ComponentProps } from "react";

// next/link with prefetching OFF by default (cost; MTG Compare and Rift Compare
// did the same). In production a <Link> to an ISR page prefetches that page's
// whole RSC payload as soon as it scrolls into view, and a target nobody has
// opened since the release renders and writes to the ISR cache on the prefetch
// alone. A set page shows hundreds of card tiles. A click still navigates
// client-side. Pass prefetch explicitly to opt one link back in.
//
// Parts of /singles are still ANOTHER Next.js app (tcgsinglesdb, basePath /singles, proxied by next.config.js): the scanner,
// the sell desk and their small pages. A client-side navigation there asks this app's router for an RSC payload it cannot render
// (the browser ended on /singles/singles.rsc; owner, 2026-12-07). Links into them are a plain <a>, a full page load. The singles
// home, search, games, sets and cards are this app's own pages since 2026-12-07 and navigate as usual. tests/link-zones.test.ts.
export const isOtherZone = (href: unknown) => typeof href === "string" && /^\/singles\/(scan|sell|about|privacy|terms|api|out)(?:[/?#]|$)/.test(href);

export default function Link({ prefetch = false, ...props }: ComponentProps<typeof NextLink>) {
  if (isOtherZone(props.href)) {
    const { href, replace, scroll, shallow, passHref, legacyBehavior, locale, ...rest } = props as ComponentProps<typeof NextLink> & { href: string };
    // eslint-disable-next-line @next/next/no-html-link-for-pages
    return <a href={href} {...(rest as ComponentProps<"a">)} />;
  }
  return <NextLink prefetch={prefetch} {...props} />;
}
