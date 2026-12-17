"use client";

import { useEffect, useState } from "react";
import Link from "@/components/Link";
import { track } from "@vercel/analytics";

// After Stripe: swaps the Checkout Session id for the buyer's key (or report pass). Asking again signs a fresh copy of the
// same key for 30 days, so reloading this page is safe. Nothing is stored here except, for a report, the pass in this
// browser so the report link keeps working.
const API = "https://riftcompare.com/api/data-api/claim";

type Got = { kind: "key"; key: string; tier: string; email: string | null } | { kind: "report"; report: string; pass: string; email: string | null };

export function ClaimKey() {
  const [state, setState] = useState<"loading" | "pending" | "error" | "ok">("loading");
  const [got, setGot] = useState<Got | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("session_id");
    if (!id) {
      setState("error");
      return;
    }
    let tries = 0;
    const ask = async () => {
      tries++;
      try {
        const r = await fetch(API, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ session_id: id }), credentials: "omit" });
        const j = (await r.json().catch(() => ({}))) as Got & { status?: string };
        if (r.status === 202 && tries < 10) {
          setState("pending");
          setTimeout(ask, 2000);
          return;
        }
        if (j.status === "ok") {
          setGot(j);
          setState("ok");
          track("data_purchase_claimed", { kind: j.kind });
          if (j.kind === "key") try { localStorage.setItem("tcgp-data-key", j.key); } catch { /* private mode */ }
          if (j.kind === "report") try { localStorage.setItem(`tcgp-report:${j.report}`, j.pass); } catch { /* private mode */ }
          return;
        }
      } catch {
        /* fall through */
      }
      setState("error");
    };
    ask();
  }, []);

  if (state === "loading" || state === "pending") return <p className="text-muted">Confirming your payment with Stripe…</p>;
  if (state === "error" || !got)
    return (
      <p>
        We couldn&apos;t find that purchase. If you paid, reply to your Stripe receipt or <Link className="link" href="/contact">contact us</Link> and we&apos;ll send your key by hand.
      </p>
    );
  if (got.kind === "report")
    return (
      <div className="card-surface flex flex-col gap-3 p-4">
        <p>Thanks{got.email ? `, ${got.email}` : ""}. Your report is ready and stays open for 90 days at this link (bookmark it):</p>
        <a className="btn-primary self-start" href={`/data/reports/${got.report}?pass=${encodeURIComponent(got.pass)}`}>Open the report</a>
      </div>
    );
  return (
    <div className="card-surface flex flex-col gap-3 p-4">
      <p>
        Thanks{got.email ? `, ${got.email}` : ""}. Your <strong>{got.tier === "pro" ? "Pro" : "Analyst"}</strong> key is below. Save it somewhere safe: it is your login to the data. Send it as
        <code className="mx-1">Authorization: Bearer &lt;key&gt;</code>.
      </p>
      <textarea readOnly className="h-28 w-full rounded border border-line bg-surface p-2 font-mono text-xs" value={got.key} onFocus={(e) => e.currentTarget.select()} />
      <button
        type="button"
        className="btn-primary self-start"
        onClick={() => {
          navigator.clipboard?.writeText(got.key).then(() => setCopied(true), () => {});
        }}
      >
        {copied ? "Copied" : "Copy key"}
      </button>
      <p className="text-sm text-muted">
        Next: <Link className="link" href="/data/docs">read the docs</Link>, or try <code>curl -H &quot;Authorization: Bearer $KEY&quot; https://tcgprices.app/api/data/v1/me</code>. To change or cancel the plan, <Link className="link" href="/contact">write to us</Link> and we do it the same day.
      </p>
    </div>
  );
}
