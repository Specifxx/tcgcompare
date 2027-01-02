import { RISE_HEADLINE, RISE_LINE } from "@/lib/plans";

// THE PRICE LOCK (owner, 2027-01-02: "make it clear that the prices are locked in for premium and it wont go up if you pay today"; "this is a
// big selling point"). One plain box under the main button while a rise is ahead; the caller decides whether it is due. The same on every site.
export function PriceLock({ title = RISE_HEADLINE, line = RISE_LINE }: { title?: string; line?: string }) {
  return (
    <div className="pl-keep" data-price-rise>
      <p>
        <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><rect x="3.5" y="8" width="11" height="7.5" rx="1.8" fill="none" stroke="currentColor" strokeWidth="1.7" /><path d="M6 8V5.8a3 3 0 0 1 6 0V8" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" /></svg>
        <strong>{title}</strong>
      </p>
      <p>{line}</p>
    </div>
  );
}
