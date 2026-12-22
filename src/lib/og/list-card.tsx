// The picture a link to one of this site's weekly lists shows on Reddit, Discord, X or in a message: the week's three biggest
// rises beside its three biggest drops, each with TCGplayer's own photo of the product, its change and its price today. Until
// 2026-12-22 it was ten lines of small text on black, and the words ran over each other (DECISIONS.md, that day).
//
// One picture for the whole site, drawn once a day, so the photos cost nothing (the rule against photos is for the product pages,
// one picture each: DECISIONS.md, 2026-11-08). Satori (next/og) draws PNG and JPEG only: a photo that cannot be read in that form
// within five seconds leaves a plain tile, never a broken picture and never an error page.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { SITE } from "@/site.config";
import { imageAt } from "@/lib/image";

export const OG_SIZE = { width: 1200, height: 630 };
const INK = "#16141a";
const MUTED = "#5b5f6b";
const LINE = "#e3e5ea";
const GROUND = "#f5f6f8";
// The site's own --up and --down (globals.css), with a wash of each behind the change.
const UP = { ink: "#147638", soft: "#e3f4e8" };
const DOWN = { ink: "#c42846", soft: "#fde8ec" };

const buf = (b: Buffer): ArrayBuffer => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;

/** The site's typefaces (SIL OFL, src/app/fonts): Archivo for words, IBM Plex Mono for figures, as files satori can read. */
function fonts() {
  return [
    { name: "Archivo", data: buf(readFileSync(join(process.cwd(), "src/lib/og/fonts/Archivo-600.woff"))), weight: 600 as const, style: "normal" as const },
    { name: "Archivo", data: buf(readFileSync(join(process.cwd(), "src/lib/og/fonts/Archivo-800.woff"))), weight: 800 as const, style: "normal" as const },
    { name: "Plex", data: buf(readFileSync(join(process.cwd(), "src/lib/og/fonts/IBMPlexMono-600.woff"))), weight: 600 as const, style: "normal" as const },
  ];
}

const mark = () => `data:image/svg+xml;base64,${readFileSync(join(process.cwd(), "public/icon.svg")).toString("base64")}`;

/**
 * A name that fits: a label the name goes on to repeat goes first ("Secret Lair Drop: Secret Lair x Dune: …" is "Secret Lair x
 * Dune: …"), then it is cut at a word, with an ellipsis, never inside one.
 */
export function clipName(full: string, max: number): string {
  const name = full.replace(/^(\S+ \S+)[^:]*:\s+(?=\1\b)/, "");
  if (name.length <= max) return name;
  const head = name.slice(0, max);
  const at = /\s/.test(name[max]) ? max : head.lastIndexOf(" ");
  return `${head.slice(0, at > max / 2 ? at : max - 1).replace(/[\s,:;(\-–]+$/, "")}…`;
}

/** A product photo as a data URL, or null when it cannot be read in time or drawn. */
export async function photoData(url: string | null | undefined): Promise<string | null> {
  const src = imageAt(url, "400w");
  if (!src || !/^https:\/\//.test(src)) return null;
  try {
    const r = await fetch(src, { headers: { accept: "image/jpeg,image/png" }, signal: AbortSignal.timeout(5000) });
    const type = (r.headers.get("content-type") ?? "").split(";")[0].trim();
    if (!r.ok || !/^image\/(jpeg|png)$/.test(type)) return null;
    return `data:${type};base64,${Buffer.from(await r.arrayBuffer()).toString("base64")}`;
  } catch {
    return null;
  }
}

export interface ListRow {
  name: string;
  image: string | null;
  /** The change over the week, in percent. */
  change: number;
  /** Today's price, formatted. */
  price: string;
}

/** "+128%", "−62%", "+4.6%": whole numbers from ten up, one decimal under it. */
export function changeText(change: number): string {
  const n = Math.abs(change);
  return `${change < 0 ? "−" : "+"}${n >= 9.95 ? Math.round(n) : n.toFixed(1)}%`;
}

function Row({ row, photo }: { row: ListRow; photo: string | null }) {
  const tone = row.change < 0 ? DOWN : UP;
  return (
    <div style={{ display: "flex", alignItems: "center", width: 536, height: 136, padding: 8, borderRadius: 18, background: "#ffffff", border: `2px solid ${LINE}` }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 124, height: 116, flexShrink: 0 }}>
        {photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={photo} alt={row.name} width={120} height={112} style={{ width: 120, height: 112, objectFit: "contain" }} />
        ) : (
          <div style={{ display: "flex", width: 72, height: 96, borderRadius: 8, background: "#eceef2" }} />
        )}
      </div>
      <div style={{ display: "flex", flexDirection: "column", width: 376, marginLeft: 14 }}>
        <div style={{ display: "flex", width: 376, fontSize: 25, fontWeight: 600, lineHeight: 1.14, color: INK }}>{clipName(row.name, 52)}</div>
        <div style={{ display: "flex", alignItems: "center", marginTop: 9 }}>
          <div style={{ display: "flex", padding: "2px 12px", borderRadius: 9, background: tone.soft, color: tone.ink, fontFamily: "Plex", fontSize: 30, fontWeight: 600, letterSpacing: -1 }}>{changeText(row.change)}</div>
          <div style={{ display: "flex", marginLeft: 14, fontFamily: "Plex", fontSize: 26, fontWeight: 600, letterSpacing: -0.6, color: MUTED }}>{row.price}</div>
        </div>
      </div>
    </div>
  );
}

function Column({ title, rows, photos, tone, empty }: { title: string; rows: ListRow[]; photos: (string | null)[]; tone: string; empty: string }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", width: 536 }}>
      <div style={{ display: "flex", fontSize: 27, fontWeight: 800, color: tone, marginBottom: 10 }}>{title}</div>
      {rows.length === 0 && <div style={{ display: "flex", fontSize: 25, fontWeight: 600, color: MUTED }}>{empty}</div>}
      {rows.map((r, i) => (
        <div key={`${r.name}-${i}`} style={{ display: "flex", marginTop: i ? 11 : 0 }}>
          <Row row={r} photo={photos[i]} />
        </div>
      ))}
    </div>
  );
}

/** The picture: a title, the day it stands for, and up to three rises beside up to three drops. */
export async function listCard({ title, day, ups, downs }: { title: string; day: string | null; ups: ListRow[]; downs: ListRow[] }): Promise<ImageResponse> {
  const up = ups.slice(0, 3);
  const down = downs.slice(0, 3);
  const photos = await Promise.all([...up, ...down].map((r) => photoData(r.image)));
  return new ImageResponse(
    (
      <div style={{ display: "flex", flexDirection: "column", width: "100%", height: "100%", background: GROUND, padding: "28px 54px 0", fontFamily: "Archivo", color: INK }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", fontSize: 50, fontWeight: 800, letterSpacing: -1.4 }}>{title}</div>
          <div style={{ display: "flex", alignItems: "center" }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={mark()} alt={SITE.name} width={60} height={60} />
            <div style={{ display: "flex", marginLeft: 8, fontSize: 32, fontWeight: 800, letterSpacing: -0.4 }}>
              <span style={{ color: SITE.theme.brand }}>{SITE.wordmark[0]}</span>
              <span style={{ marginLeft: 8 }}>{SITE.wordmark[1]}</span>
            </div>
          </div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", marginTop: 14 }}>
          <Column title="Biggest rises" rows={up} photos={photos.slice(0, up.length)} tone={UP.ink} empty="Nothing rose this week." />
          <Column title="Biggest drops" rows={down} photos={photos.slice(up.length)} tone={DOWN.ink} empty="Nothing fell this week." />
        </div>
        <div style={{ display: "flex", marginTop: 14, fontSize: 22, fontWeight: 600, color: MUTED }}>{`TCGplayer market prices${day ? `, week to ${day}` : ", checked every day"}`}</div>
      </div>
    ),
    // Lower case on purpose: it replaces next/og's own year-long "cache-control" instead of being joined onto it.
    { ...OG_SIZE, fonts: fonts(), headers: { "cache-control": "public, max-age=3600, s-maxage=86400" } },
  );
}
