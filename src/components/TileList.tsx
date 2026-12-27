"use client";
// A long list's cards. A client component on purpose: a server component's markup is sent twice, once as HTML and once in React's
// own data, which put /sealed/booster-pack at 2.8 MB when Google reads only the first 2 MB of a page (DECISIONS.md, "Long lists
// are sent once"). Every card's link, name and price is in the server's HTML; a folded card's photo, stock line and button are drawn
// once the page is awake (2026-12-25), so a phone has the first cards sooner.
import { useEffect, useState } from "react";
import { TileFace } from "@/components/TileFace";
import { unpackTile } from "@/lib/tile-pack";

export function TileList({ tiles, first }: { tiles: string[]; first: number }) {
  const [awake, setAwake] = useState(false);
  useEffect(() => {
    const wake = () => setAwake(true);
    // The first touch of the page or its first idle moment, whichever comes first.
    window.addEventListener("pointerdown", wake, { once: true, passive: true });
    const t = window.setTimeout(wake, 1200);
    return () => {
      window.removeEventListener("pointerdown", wake);
      window.clearTimeout(t);
    };
  }, []);
  return (
    <>
      {tiles.map((line, i) => {
        const folded = i >= first || undefined;
        const t = unpackTile(line);
        return <TileFace key={t.slug} {...t} folded={folded} eager={i < 4 || undefined} lite={(!awake && folded) || undefined} />;
      })}
    </>
  );
}
