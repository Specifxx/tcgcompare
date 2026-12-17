"use client";

import { useState } from "react";
import { track } from "@vercel/analytics";

// Starts a TCG Prices Data checkout on RiftCompare's Stripe account (it holds the live account and signs the keys;
// Specifxx/TCGEmpire lib/data-api/). The buyer pays on Stripe and comes back to /data/welcome for the key or report.
const API = "https://riftcompare.com/api/data-api/checkout";

export function BuyData({ tier, report, title, label, className = "btn-primary" }: { tier?: "analyst" | "pro"; report?: string; title?: string; label: string; className?: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function go() {
    setBusy(true);
    setError("");
    track("data_checkout_start", { what: tier ?? `report:${report}` });
    try {
      const r = await fetch(API, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(tier ? { tier } : { report, title }), credentials: "omit" });
      const j = (await r.json().catch(() => ({}))) as { url?: string; error?: string };
      if (j.url) {
        window.location.href = j.url;
        return;
      }
      setError(j.error ?? "Couldn't start checkout. Try again.");
    } catch {
      setError("Couldn't reach checkout. Check your connection and try again.");
    }
    setBusy(false);
  }
  return (
    <div className="flex flex-col gap-1">
      <button type="button" className={className} onClick={go} disabled={busy}>
        {busy ? "Opening checkout…" : label}
      </button>
      {error && <p className="text-xs text-red-600" role="alert">{error}</p>}
    </div>
  );
}
