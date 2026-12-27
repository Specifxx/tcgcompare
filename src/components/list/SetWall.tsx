"use client";
// One game's sets: the newest as photo tiles, the rest as rows folded away until "Show all" or a search (FoldFinder.tsx reads data-ff
// and .ff-x). A client component for the reason TileList.tsx is one: each set is sent once, as one line (lib/pack.ts), not as its
// markup a second time. Every link is in the server's HTML.
import Link from "@/components/Link";
import { unpackLine, unpackPhoto } from "@/lib/pack";

export function SetWall({ sets, first }: { sets: string[]; first: number }) {
  const all = sets.map((line) => {
    const [slug, name, date, counts, soon, photo] = unpackLine(line);
    return { slug, name, date, counts, soon: soon === "1", photo: unpackPhoto(photo) };
  });
  return (
    <>
      <ul className="set-wall">
        {all.slice(0, first).map((s) => (
          <li key={s.slug} data-ff={s.name.toLowerCase()}>
            <Link href={`/sets/${s.slug}`} className="sw-tile">
              <span className="sw-art">
                {s.photo ? <img src={s.photo} alt={`${s.name} sealed product`} loading="lazy" decoding="async" width={400} height={400} className="sw-photo" /> : <span aria-hidden="true">{s.name.slice(0, 1)}</span>}
              </span>
              <span className="sw-name">{s.name}</span>
              <span className="sw-date">
                {s.soon && <span className="set-row-soon !mr-0">Pre-order</span>}
                {s.date}
              </span>
              <span className="sw-stock">{s.counts}</span>
            </Link>
          </li>
        ))}
      </ul>
      {all.length > first && (
        <ul className="set-list set-rest">
          {all.slice(first).map((s) => (
            <li key={s.slug} data-ff={s.name.toLowerCase()} className="set-row ff-x">
              <Link href={`/sets/${s.slug}`} className="set-row-link">
                <span className="set-row-name">{s.name}</span>
                <span className="set-row-meta">{`${s.soon ? "Pre-order · " : ""}${s.date} · ${s.counts}`}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
