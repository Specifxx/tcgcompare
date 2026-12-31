"use client";
// "Open virtual packs" on a set page: components/rip (the same files on every card site) over real cards at published pull rates
// (lib/virtual-pack.ts). The opener and its cards are asked for only when it comes near the screen. A game: nothing to pay, nothing to win.
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { track } from "@vercel/analytics";
import { goHref } from "@/lib/affiliate";
import type { VirtualPack } from "@/lib/virtual-pack";

const Rip = dynamic(() => import("@/components/rip/Rip").then((m) => m.Rip), { ssr: false });
const usd = (c: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(Math.round(c) / 100);

/** `pages`: our own page of each sealed product of the set, by TCGplayer id. */
export function OpenPacks({ setId, setName, pages }: { setId: number; setName: string; pages: Record<number, string> }) {
  const root = useRef<HTMLElement>(null);
  const [near, setNear] = useState(false);
  const [got, setGot] = useState<VirtualPack | null>(null);
  const [failed, setFailed] = useState(false);
  const [tries, setTries] = useState(0);

  useEffect(() => {
    const el = root.current;
    if (!el || typeof IntersectionObserver === "undefined") return setNear(true);
    const io = new IntersectionObserver((es) => es.some((e) => e.isIntersecting) && (setNear(true), io.disconnect()), { rootMargin: "600px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!near) return;
    const stop = new AbortController();
    setFailed(false);
    fetch(`/api/opener/${setId}`, { signal: stop.signal })
      .then((r) => (r.ok ? (r.json() as Promise<VirtualPack>) : Promise.reject(new Error(String(r.status)))))
      .then(setGot)
      .catch((e: Error) => e.name !== "AbortError" && setFailed(true));
    return () => stop.abort();
  }, [near, setId, tries]);

  return (
    <section ref={root} id="open" aria-labelledby="open-h" className="scroll-mt-24">
      <h2 id="open-h" className="sec-h2 font-display text-xl font-bold sm:text-2xl">Open virtual {setName.replace(/^[A-Z0-9-]+: /, "")} packs</h2>
      <p className="mb-4 mt-1 text-sm text-muted">Real cards at published pull rates and TCGplayer&rsquo;s market prices (US$), before selling fees. A game: nothing to pay, nothing to win.</p>
      <div className="min-h-[680px]">
        {got ? (
          <Rip
            src={got.src}
            money={usd}
            sign="$"
            source={`Ours come from ${got.rates}.`}
            cardLink={(c) => ({ href: goHref({ url: `https://www.tcgplayer.com/product/${c.id}`, source: "tcgplayer", market: "US" }, Number(c.id), "opener-card") })}
            // Our own page of prices at every store, so not a paid link.
            boxLink={(k) => { const to = pages[got.ids[k]]; return to ? { href: to, target: undefined, rel: undefined } : null; }}
            onEvent={(name) => track("pack_open", { k: name === "rip" ? "open" : name })}
          />
        ) : (
          <div className="grid min-h-[680px] place-items-center rounded-2xl border border-line text-sm text-muted" aria-busy={!failed}>
            {failed ? (
              <div className="text-center" role="alert">
                <p>That didn&rsquo;t load.</p>
                <button type="button" onClick={() => setTries((n) => n + 1)} className="btn-ghost mt-3 min-h-11 px-4">Try again</button>
              </div>
            ) : (
              <p>Getting the cards…</p>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
