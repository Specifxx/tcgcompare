import type { Metadata } from "next";
import { ClaimKey } from "@/components/data/ClaimKey";

// Where Stripe sends a TCG Prices Data buyer (?session_id=…): the key or report pass is claimed in the browser.
export const metadata: Metadata = { title: "Your TCG Prices Data purchase", robots: { index: false, follow: false } };

export default function Welcome() {
  return (
    <article className="flex max-w-2xl flex-col gap-4">
      <h1 className="font-display text-3xl font-black">Thanks for buying TCG Prices Data</h1>
      <ClaimKey />
    </article>
  );
}
