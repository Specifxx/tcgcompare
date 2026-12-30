"use client";

// "Email me when it drops below": the price alert form every Compare Empire
// sister site shares (DECISIONS.md, "Price alerts through RiftCompare's shared
// service", 2026-11-02). This site keeps no address: the form posts to
// RiftCompare's alert service, which emails a confirmation first and then
// checks this site's own /alert-feed.json once a day. Only the site key,
// product id, region, price and address are sent, plus an UNTICKED box for
// the site's weekly biggest-drops email (2026-11-08, opt-in only). Inline
// only, under a quiet link (no pop-up, owner 2026-10-27). Styling is inherited (currentColor and
// translucent borders) so the same file sits on light and dark sites; a site
// passes its own button class. The same file is copied into every site.
import { useState, type CSSProperties, type FormEvent } from "react";
import { track } from "@vercel/analytics";
import { planClick, usePlan } from "@/components/plans/plan-adapter";
import { xpSignup } from "@/components/Xp";

export const ALERT_SERVICE = "https://riftcompare.com/api/sister-alerts";
export const ALERT_PRIVACY = "/privacy";

const box: CSSProperties = { border: "1px solid rgba(127,127,127,.35)", borderRadius: 10, padding: "12px 14px", marginTop: 8 };
const field: CSSProperties = { width: "100%", boxSizing: "border-box", padding: "8px 10px", border: "1px solid rgba(127,127,127,.45)", borderRadius: 8, background: "transparent", color: "inherit", font: "inherit", fontSize: 14 };
const label: CSSProperties = { display: "block", fontSize: 13, fontWeight: 600, margin: "10px 0 4px" };
const hint: CSSProperties = { fontSize: 12, opacity: 0.75, margin: "8px 0 0" };
const defaultButton: CSSProperties = { marginTop: 12, padding: "8px 16px", borderRadius: 8, border: "1px solid currentColor", background: "transparent", color: "inherit", font: "inherit", fontWeight: 600, cursor: "pointer" };
const hidden: CSSProperties = { position: "absolute", left: -10000, width: 1, height: 1, overflow: "hidden" };

const SYMBOL: Record<string, string> = { US: "US$", CA: "CA$", AU: "A$", NZ: "NZ$", SG: "S$", UK: "£", EU: "€" };

/** 10% under today's price, rounded down to a whole unit (the service's suggestedTarget). */
export function suggestTarget(cents: number): number {
  return Math.max(100, Math.floor((cents * 0.9) / 100) * 100);
}

/** "12.5" / "12,50" / "£12" → 1250; null when it isn't a positive amount. */
export function parseAmount(s: string): number | null {
  const t = s.replace(/[^\d.,]/g, "").replace(/,(\d{1,2})$/, ".$1").replace(/,/g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(t)) return null;
  const c = Math.round(Number(t) * 100);
  return c > 0 && c < 100_000_000 ? c : null;
}

/** After an alert is set: the next step up, one line (owner, 2026-12-30: "a couple more promotions"). A member never sees it. */
function MoreAlerts() {
  const { level } = usePlan();
  if (level) return null;
  return (
    <p style={{ ...hint, opacity: 1 }}>
      Watching more than one? <a href="/premium?from=alerts" style={{ textDecoration: "underline", fontWeight: 600 }} onClick={() => planClick("line:alert")}>Watch 200 with Premium, free for 7 days</a>
    </p>
  );
}

type State = { status: "idle" | "sending" } | { status: "done"; confirm: boolean; weekly: boolean } | { status: "error"; message: string };

function PriceDropForm({
  site,
  productId,
  region,
  priceCents,
  className,
  buttonClassName,
  summary = "Email me when the price drops",
  defaultOpen = false,
  from = "page",
}: {
  /** this site's key in the alert service ("mtg", "gundam", …) */
  site: string;
  productId: string;
  /** the visitor's region, as the page shows it */
  region: string;
  /** the lowest in-stock store price in that region today, if any */
  priceCents: number | null;
  className?: string;
  buttonClassName?: string;
  summary?: string;
  /** Show the target-price field already open (the product page: inline, never a pop-up). */
  defaultOpen?: boolean;
  /** where on the page this form is ("top" | "page"), sent with the open/saved window event */
  from?: string;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const [state, setState] = useState<State>({ status: "idle" });
  const sym = SYMBOL[region] ?? "";
  const start = priceCents ? (suggestTarget(priceCents) / 100).toFixed(0) : "";

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    if (String(f.get("website") ?? "")) return setState({ status: "done", confirm: true, weekly: false });
    const weekly = f.get("weekly") === "on";
    const targetCents = parseAmount(String(f.get("target") ?? ""));
    if (!targetCents) return setState({ status: "error", message: "Enter the price you want, like 45 or 45.50." });
    setState({ status: "sending" });
    try {
      const r = await fetch(ALERT_SERVICE, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ site, productId, region, email: String(f.get("email") ?? ""), weekly, targetCents }),
      });
      const j = (await r.json().catch(() => ({}))) as { ok?: boolean; status?: string; error?: string };
      if (r.ok && j.ok) {
        window.dispatchEvent(new CustomEvent("price-alert", { detail: { kind: "saved", from } }));
        xpSignup();
      }
      setState(r.ok && j.ok ? { status: "done", confirm: j.status !== "active", weekly } : { status: "error", message: j.error || "Couldn't save your alert. Please try again." });
    } catch {
      setState({ status: "error", message: "Couldn't save your alert. Check your connection and try again." });
    }
  }

  if (!open) {
    return (
      <div className={className}>
        <button type="button" onClick={() => {
            setOpen(true);
            window.dispatchEvent(new CustomEvent("price-alert", { detail: { kind: "open", from } }));
          }} style={{ background: "none", border: 0, padding: 0, color: "inherit", font: "inherit", fontSize: 14, fontWeight: 600, textDecoration: "underline", cursor: "pointer" }}>
          {summary}
        </button>
      </div>
    );
  }
  if (state.status === "done") {
    return (
      <div className={className} style={box} role="status">
        <strong>{state.confirm ? "Check your inbox to confirm." : "Done. Your alert is on."}</strong>
        <p style={{ ...hint, opacity: 0.85 }}>
          {state.confirm ? "One click in the email we just sent, and we'll email you when a store reaches your price." : "We check prices once a day and email you when a store reaches your price."}
          {state.weekly ? " The weekly price drops email starts within about a week." : ""}
        </p>
        <MoreAlerts />
      </div>
    );
  }
  return (
    <form className={className} style={box} onSubmit={submit}>
      <strong style={{ fontSize: 15 }}>Email me when the price drops</strong>
      <label style={label} htmlFor={`pa-target-${from}-${productId}`}>
        When a {region} store has it for {sym || "this price"} or less
      </label>
      <input id={`pa-target-${from}-${productId}`} name="target" inputMode="decimal" required defaultValue={start} placeholder={start || "45"} style={field} autoComplete="off" />
      <label style={label} htmlFor={`pa-email-${from}-${productId}`}>
        Your email
      </label>
      <input id={`pa-email-${from}-${productId}`} name="email" type="email" required autoComplete="email" placeholder="Your email address" style={field} />
      <label style={{ display: "flex", gap: 8, alignItems: "flex-start", fontSize: 13, margin: "10px 0 0", cursor: "pointer" }}>
        <input type="checkbox" name="weekly" style={{ marginTop: 3 }} />
        <span>Also email me this site&rsquo;s biggest price drops once a week</span>
      </label>
      <div style={hidden} aria-hidden="true">
        <label>
          Website <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <button type="submit" disabled={state.status === "sending"} className={buttonClassName} style={buttonClassName ? { marginTop: 12 } : defaultButton}>
        {state.status === "sending" ? "Saving…" : "Set price alert"}
      </button>
      {state.status === "error" && (
        <p role="alert" style={{ ...hint, opacity: 1, color: "#c0392b" }}>
          {state.message}
        </p>
      )}
      <p style={hint}>
        Free, no account. We email you once to confirm, then only when a store reaches your price (and once a week if you ticked the box); every email has a stop link, and alerts end after six months. Sent by our shared alert service (<a href={ALERT_PRIVACY} style={{ color: "inherit" }}>privacy</a>).
      </p>
    </form>
  );
}

type PriceAlertProps = Parameters<typeof PriceDropForm>[0];

/**
 * The card page's alert form. With an in-stock price in the visitor's region it is the price-drop alert above; with none
 * (sold out there) it is "email me when it's back in stock" (owner, 2026-11-18: back-in-stock alerts free for everyone, on
 * RiftCompare's shared service as kind "restock", the same double opt-in). Event `restock_signup` {member, region}.
 */
export function PriceAlertForm(props: PriceAlertProps) {
  return props.priceCents == null ? <RestockForm {...props} /> : <PriceDropForm {...props} />;
}

type RestockState = { status: "idle" | "sending" } | { status: "done"; confirm: boolean } | { status: "error"; message: string };

function RestockForm({ site, productId, region, className, buttonClassName, defaultOpen = false, from = "page" }: PriceAlertProps) {
  const [open, setOpen] = useState(defaultOpen);
  const [state, setState] = useState<RestockState>({ status: "idle" });

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    if (String(f.get("website") ?? "")) return setState({ status: "done", confirm: true });
    setState({ status: "sending" });
    try {
      const r = await fetch(ALERT_SERVICE, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ site, productId, region, email: String(f.get("email") ?? ""), kind: "restock" }),
      });
      const j = (await r.json().catch(() => ({}))) as { ok?: boolean; status?: string; error?: string };
      if (r.ok && j.ok) {
        try {
          track("restock_signup", { member: "no", region });
          xpSignup();
        } catch {
          /* analytics never gets in the way */
        }
        window.dispatchEvent(new CustomEvent("price-alert", { detail: { kind: "saved", from } }));
        setState({ status: "done", confirm: j.status !== "active" });
      } else setState({ status: "error", message: j.error || "Couldn't save that. Please try again." });
    } catch {
      setState({ status: "error", message: "Couldn't save that. Check your connection and try again." });
    }
  }

  if (!open) {
    return (
      <div className={className}>
        <button type="button" onClick={() => {
            setOpen(true);
            window.dispatchEvent(new CustomEvent("price-alert", { detail: { kind: "open", from } }));
          }} style={{ background: "none", border: 0, padding: "10px 0", color: "inherit", font: "inherit", fontSize: 14, fontWeight: 600, textDecoration: "underline", cursor: "pointer" }}>
          Email me when it&rsquo;s back in stock
        </button>
      </div>
    );
  }
  if (state.status === "done") {
    return (
      <div className={className} style={box} role="status">
        <strong>{state.confirm ? "Check your inbox to confirm." : "Done. We'll tell you when it's back."}</strong>
        <p style={{ ...hint, opacity: 0.85 }}>
          {state.confirm ? "One click in the email we just sent, and we'll email you when a store has it in stock again." : "We check stores once a day and email you when one has it in stock again."}
        </p>
        <MoreAlerts />
      </div>
    );
  }
  return (
    <form className={className} style={box} onSubmit={submit}>
      <strong style={{ fontSize: 15 }}>Sold out in {region}. Get an email when it&rsquo;s back in stock.</strong>
      <label style={label} htmlFor={`rs-email-${from}-${productId}`}>
        Your email
      </label>
      <input id={`rs-email-${from}-${productId}`} name="email" type="email" required autoComplete="email" placeholder="Your email address" style={field} />
      <div style={hidden} aria-hidden="true">
        <label>
          Website <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <button type="submit" disabled={state.status === "sending"} className={buttonClassName} style={buttonClassName ? { marginTop: 12 } : defaultButton}>
        {state.status === "sending" ? "Saving…" : "Email me"}
      </button>
      {state.status === "error" && (
        <p role="alert" style={{ ...hint, opacity: 1, color: "#c0392b" }}>
          {state.message}
        </p>
      )}
      <p style={hint}>
        Free, no account. We email you once to confirm, then only when a store has it again; every email has a stop link, and alerts end after six months. Sent by our shared alert service (<a href={ALERT_PRIVACY} style={{ color: "inherit" }}>privacy</a>).
      </p>
    </form>
  );
}
