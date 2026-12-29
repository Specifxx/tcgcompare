"use client";

// COLLECTOR 2026 WRAPPED on TCG Prices (owner, 2026-12-14; lib/wrapped-card.ts). Made in this browser from the visitor's own
// collection (lib/vault.ts) at today's prices, exactly as /collection values it; nothing about it is sent anywhere, and it
// leaves the phone only when they share or save it.
//
// Events (Vercel Analytics + GA4): wrapped_view {state, from}, wrapped_share {how, persona}, brag_share {kind: "wrapped", how},
// wrapped_save, wrapped_cta {to}. Shared links carry utm_medium=brag-card&utm_campaign=wrapped-2026; a view with
// from=share is someone who arrived from another collector's card.
import { useEffect, useMemo, useState } from "react";
import { track as vercelTrack } from "@vercel/analytics";
import { formatMoney, onVaultChange, readVault, track as gaTrack, valueItems, type PriceFile, type VaultItem } from "@/lib/vault";
import { bragLink, saveBlob, shareBrag, whenIdle } from "@/lib/brag-card";
import { hasWrapped, prepareWrapped, wrappedModel, wrappedPhase, wrappedText, WRAPPED_CAMPAIGN, WRAPPED_YEAR } from "@/lib/wrapped-card";
import { collectionWrappedStats } from "@/lib/wrapped-collection";
import { VAULT_SITE } from "./vault-config";
import { useCardPrices } from "./useCardPrices";

/** The site's indigo, lightened to read on the card's navy (the brag cards' accent). */
const ACCENT = "#818cf8";
const PATH = "/collection/wrapped";

function send(name: string, params: Record<string, string | number | undefined>) {
  const clean = Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined)) as Record<string, string | number>;
  try {
    vercelTrack(name, clean);
  } catch {
    /* best effort */
  }
  gaTrack(name, clean);
}

export function VaultWrapped() {
  const [phase, setPhase] = useState<ReturnType<typeof wrappedPhase> | null>(null);
  const [items, setItems] = useState<VaultItem[] | null>(null);
  const [file, setFile] = useState<PriceFile | null>(null);
  const [fileDone, setFileDone] = useState(false);
  const [src, setSrc] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);

  useEffect(() => {
    setPhase(wrappedPhase(Date.now(), new URLSearchParams(location.search).get("preview") === "1"));
    const sync = () => setItems(readVault());
    sync();
    fetch("/collection-prices.json", { credentials: "omit" })
      .then((r) => (r.ok ? r.json() : null))
      .then((j: PriceFile | null) => setFile(j))
      .catch(() => setFile(null))
      .finally(() => setFileDone(true));
    return onVaultChange(sync);
  }, []);

  const cards = useCardPrices((items ?? []).map((i) => i.id));
  const ready = items != null && fileDone && cards.ready;
  const stats = useMemo(() => (ready && items ? collectionWrappedStats(valueItems(items, file, cards.prices)) : null), [ready, items, file, cards.prices]);
  const model = useMemo(
    () =>
      hasWrapped(stats)
        ? wrappedModel({ site: VAULT_SITE.name, host: typeof location === "undefined" ? "tcgprices.app" : location.host, accent: ACCENT, stats, money: (c) => formatMoney(c, stats.currency) })
        : null,
    [stats],
  );
  const state = phase == null || (phase === "open" && !ready) ? null : phase !== "open" ? phase : model ? "ready" : "empty";

  useEffect(() => {
    if (!state) return;
    const from = new URLSearchParams(location.search).get("utm_campaign") === WRAPPED_CAMPAIGN ? "share" : "direct";
    send("wrapped_view", { state, from, persona: model?.persona.key });
    // once, when the state is first known
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state == null]);

  const key = model ? JSON.stringify(model) : "";
  useEffect(() => {
    if (!model) return;
    let url: string | null = null;
    let live = true;
    const cancel = whenIdle(() =>
      void prepareWrapped(model).then((b) => {
        if (!live || !b) return;
        url = URL.createObjectURL(b);
        setSrc(url);
      }),
    );
    return () => {
      live = false;
      cancel();
      if (url) URL.revokeObjectURL(url);
    };
    // the model is compared by value
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  if (!state) return <p className="ce-vault-muted mt-6">Loading your collection…</p>;
  if (state === "soon")
    return (
      <Panel title={`Your ${WRAPPED_YEAR} Wrapped opens on 18 December`}>
        <p>Come back then for your collector year in one picture: what your collection is worth, your top card, your favourite game and the kind of collector you were.</p>
        <a className="ce-vault-btn is-primary" href="/collection">Open my collection</a>
      </Panel>
    );
  if (state === "closed")
    return (
      <Panel title={`${WRAPPED_YEAR} Wrapped has closed`}>
        <p>It ran from 18 December to 5 January. Your collection is still here, with what everything is worth today.</p>
        <a className="ce-vault-btn is-primary" href="/collection">Open my collection</a>
      </Panel>
    );
  if (state === "empty" || !model)
    return (
      <Panel title={`See your ${WRAPPED_YEAR} collector Wrapped`}>
        <p>
          Your year in one picture, ready for your story: what your collection is worth, your top card, your favourite game and the kind of
          collector you were. It is made from the cards and sealed you track here, free and with nothing to install, and only you see it until
          you share it. Add what you own (or import the list from another app) and come back.
        </p>
        <a className="ce-vault-btn is-primary" href="/collection" onClick={() => send("wrapped_cta", { to: "add" })}>
          Add my cards
        </a>
      </Panel>
    );

  const share = async () => {
    const blob = await prepareWrapped(model);
    const how = await shareBrag(blob, wrappedText(model), bragLink(location.origin, PATH, WRAPPED_CAMPAIGN), `my-${WRAPPED_YEAR}-wrapped`);
    if (how === "cancelled" || how === "failed") return;
    if (how === "saved" || how === "copied") setNote("Picture saved and link copied: post it with the link.");
    send("wrapped_share", { how, persona: model.persona.key });
    send("brag_share", { kind: "wrapped", how });
  };
  const save = async () => {
    const blob = await prepareWrapped(model);
    if (!blob) return;
    saveBlob(blob, `my-${WRAPPED_YEAR}-wrapped.jpg`);
    setNote("Saved. Post it to your story, Discord or Reddit.");
    send("wrapped_save", { persona: model.persona.key });
  };

  return (
    <div className="mt-6 flex flex-col items-center gap-5 sm:flex-row sm:items-start sm:gap-8" data-wrapped>
      <div className="w-full max-w-[340px] shrink-0">
        <div className="aspect-[9/16] w-full overflow-hidden rounded-2xl bg-slate-900">
          {src ? (
            // A blob URL drawn in this browser: nothing to optimise.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={src} alt={`My ${WRAPPED_YEAR} collector Wrapped: ${model.persona.name}, ${model.value}`} className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-slate-300">Drawing your Wrapped…</div>
          )}
        </div>
      </div>
      <div className="flex w-full flex-col gap-3">
        <p className="text-xs font-bold uppercase tracking-wide opacity-60">This year you were</p>
        <p className="text-3xl font-extrabold">{model.persona.name}</p>
        <p className="opacity-80">{model.persona.line}</p>
        <dl className="mt-1 grid grid-cols-2 gap-2">
          <div className="rounded-lg border border-black/10 p-3">
            <dt className="text-[11px] uppercase opacity-60">{model.valueLabel.replace(/^My /, "Your ")}</dt>
            <dd className="text-lg font-extrabold">{model.value}</dd>
          </div>
          {model.tiles.map((t) => (
            <div key={t.label} className="rounded-lg border border-black/10 p-3">
              <dt className="text-[11px] uppercase opacity-60">{t.label}</dt>
              <dd className={`text-lg font-extrabold ${t.tone === "up" ? "text-emerald-600" : ""}`}>{t.value}</dd>
              {t.sub && <dd className="truncate text-xs opacity-70">{t.sub}</dd>}
            </div>
          ))}
        </dl>
        <div className="mt-2 flex flex-wrap gap-2">
          <button type="button" className="ce-vault-btn is-primary" onClick={share}>
            Share my Wrapped
          </button>
          <button type="button" className="ce-vault-btn" onClick={save}>
            Save the picture
          </button>
        </div>
        {note && (
          <p className="text-sm opacity-80" role="status">
            {note}
          </p>
        )}
        <p className="text-xs opacity-60">Made in your browser from your own collection at today&apos;s prices. Nobody else sees it unless you share it.</p>
      </div>
    </div>
  );
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mt-6 flex flex-col items-start gap-3 rounded-2xl border border-black/10 p-5 sm:p-7">
      <h2 className="text-xl font-bold">{title}</h2>
      {children}
    </div>
  );
}

/** The way in from /collection: only while Wrapped runs, and only with something in the collection to make it from. */
export function VaultWrappedLink() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const check = () => setShow(wrappedPhase(Date.now(), new URLSearchParams(location.search).get("preview") === "1") === "open" && readVault().length > 0);
    check();
    return onVaultChange(check);
  }, []);
  if (!show) return null;
  return (
    <a
      href={PATH}
      data-wrapped-entry
      onClick={() => send("wrapped_cta", { to: "open" })}
      className="mt-4 flex items-center justify-between gap-3 rounded-2xl border border-indigo-300 bg-indigo-50 p-4 text-slate-900 no-underline hover:border-indigo-500"
    >
      <span>
        <span className="block text-lg font-extrabold">Your {WRAPPED_YEAR} Wrapped is ready</span>
        <span className="block text-sm opacity-75">Your collector year in one picture, made for your story.</span>
      </span>
      <span className="ce-vault-btn is-primary shrink-0">See it</span>
    </a>
  );
}
