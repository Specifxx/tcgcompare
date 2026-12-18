"use client";

// The share-link wrapper (lib/link-wrap.ts): paste a TCGplayer, eBay or Amazon link, pick where you'll share it, copy a short
// tcgprices.app/l/... link that opens our price comparison for that product. Nothing is stored; the product name comes from
// /api/wrap/<id> (CDN-cached). The copy sends one Vercel event, wrap_copy { surface, kind }.
import { useEffect, useState } from "react";
import { track } from "@vercel/analytics";
import { readSharedLink, wrapPath, WRAP_DISCLOSURE, WRAP_SURFACE_LABEL, type WrapSurface } from "@/lib/link-wrap";

const CHOICES: WrapSurface[] = ["discord", "reddit", "ig", "x", "fb", "chat", "tool"];

export function ShareLinkTool({ origin }: { origin: string }) {
  const [text, setText] = useState("");
  const [surface, setSurface] = useState<WrapSurface>("discord");
  const [name, setName] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const link = readSharedLink(text);
  const short = link ? `${origin}${wrapPath(link, surface)}` : null;

  useEffect(() => {
    setName(null);
    setCopied(false);
    if (link?.kind !== "tcgplayer") return;
    let live = true;
    fetch(`/api/wrap/${link.id}`)
      .then((r) => r.json())
      .then((j: { found: boolean; name?: string }) => live && setName(j.found ? j.name ?? null : ""))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [link?.kind === "tcgplayer" ? link.id : link?.words]); // eslint-disable-line react-hooks/exhaustive-deps

  const copy = async () => {
    if (!short) return;
    try {
      await navigator.clipboard.writeText(short);
      setCopied(true);
      track("wrap_copy", { surface, kind: link?.kind === "tcgplayer" ? "tcgplayer" : (link?.market ?? "other").toLowerCase() });
    } catch {}
  };

  const opens =
    !link ? null
    : link.kind === "tcgplayer" && name ? `Opens our price comparison for ${name}.`
    : link.kind === "tcgplayer" && name === "" ? `We don't compare this exact product yet, so it opens our search for “${link.words || "this product"}”.`
    : link.kind === "tcgplayer" ? "Looking it up…"
    : `Opens our search for “${link.words}”, with every store's price beside each match.`;

  return (
    <section aria-label="Make a share link" className="card-surface mt-6 p-4 sm:p-6">
      <label className="block min-w-0">
        <span className="mb-1.5 block text-sm font-semibold">Paste a TCGplayer, eBay or Amazon product link</span>
        <input
          type="url"
          inputMode="url"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="https://www.tcgplayer.com/product/…"
          className="h-11 w-full min-w-0 rounded-xl border border-ink-700 bg-ink-900 px-3 text-base outline-none focus:border-brand"
        />
      </label>
      <fieldset className="mt-4">
        <legend className="mb-1.5 text-sm font-semibold">Where will you share it?</legend>
        <div className="flex flex-wrap gap-2">
          {CHOICES.map((c) => (
            <button key={c} type="button" onClick={() => setSurface(c)} aria-pressed={surface === c} className={`chip ${surface === c ? "chip-on" : ""}`}>
              {WRAP_SURFACE_LABEL[c]}
            </button>
          ))}
        </div>
      </fieldset>
      {text && !link && <p className="mt-4 text-sm text-muted">That doesn’t look like a product link. Paste the whole address, starting with https://.</p>}
      {short && (
        <div className="mt-5">
          <div className="flex min-w-0 items-center gap-2">
            <code className="min-w-0 flex-1 truncate rounded-lg border border-ink-700 bg-ink-900 px-3 py-2 text-sm">{short}</code>
            <button type="button" onClick={copy} className="btn-primary h-10 shrink-0 px-4">
              {copied ? "Copied" : "Copy link"}
            </button>
          </div>
          <p className="mt-2 text-sm">{opens}</p>
          <p className="mt-1 text-xs text-muted">{WRAP_DISCLOSURE}</p>
        </div>
      )}
    </section>
  );
}
