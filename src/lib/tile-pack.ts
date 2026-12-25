// A product card's values as one line, and back (lib/pack.ts): what FilterGrid.tsx sends TileList.tsx.
import type { TileView } from "@/components/TileFace";
import { packLine, packPhoto, unpackLine, unpackPhoto } from "@/lib/pack";

export const packTile = (t: TileView): string =>
  packLine([t.slug, t.name, t.price, t.unit, t.open ? (t.pre ? "p" : "o") : "", t.k, t.lc, packPhoto(t.img), t.sub, t.kase]);

export function unpackTile(line: string): TileView {
  const [slug, name, price, unit = "", state = "", k, lc, photo, sub, kase] = unpackLine(line);
  return { slug, name, alt: name, price, unit, open: state !== "", pre: state === "p", k: k || undefined, lc: lc || undefined, img: unpackPhoto(photo), sub: sub || undefined, kase: kase || undefined };
}
