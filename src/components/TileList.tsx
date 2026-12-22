"use client";
// A long list's cards. A client component on purpose: a server component's markup is sent twice, once as HTML and once in React's
// own data, which put /sealed/booster-pack at 2.8 MB when Google reads only the first 2 MB of a page (DECISIONS.md, "Long lists
// are sent once"). Every card and its link is still in the server's HTML; only the second copy shrinks.
import { TileFace, type TileView } from "@/components/TileFace";

export function TileList({ tiles }: { tiles: TileView[] }) {
  return <>{tiles.map((t) => <TileFace key={t.slug} {...t} />)}</>;
}
