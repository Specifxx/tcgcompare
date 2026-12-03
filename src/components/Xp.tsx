"use client";
// The test kit's pieces for a page (lib/xp.ts):
//   <XpShow id arm>   one arm's markup. Every arm is in the server HTML; the arms but the control carry `hidden`, and the boot
//                     script's CSS shows the visitor's own arm before the first paint (display: contents, so the wrapper adds no box).
//   <XpSeen id />     the exposure: once a visit, when the page that carries the test is drawn. Render it only where the test applies.
//   <XpRoot />        once in the root layout: counts a return (`back`). Buy clicks reach the kit from BuyClickTracker (xpBuy).
import { useEffect, type ReactNode } from "react";
import { XP_TESTS, xpGoal, xpReturn, xpSeen } from "@/lib/xp";

export function XpShow({ id, arm, inline = false, children }: { id: string; arm: string; inline?: boolean; children: ReactNode }) {
  const control = XP_TESTS.find((t) => t.id === id)?.arms[0];
  const Tag = inline ? "span" : "div";
  return (
    <Tag data-xps={`${id}-${arm}`} hidden={arm !== control} style={arm === control ? { display: "contents" } : undefined}>
      {children}
    </Tag>
  );
}

export function XpSeen({ id }: { id: string }) {
  useEffect(() => xpSeen(id), [id]);
  return null;
}

export function XpRoot() {
  useEffect(() => xpReturn(), []);
  return null;
}

/** For the sign-up forms: a price alert, a back-in-stock alert or the weekly email was taken. */
export const xpSignup = () => xpGoal("signup");
