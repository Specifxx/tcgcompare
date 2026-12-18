"use client";
// The test kit's pieces for a page (lib/xp.ts):
//   <XpShow id arm>   one arm's markup. Every arm is in the server HTML; the arms but the control carry `hidden`, and the boot
//                     script's CSS shows the visitor's own arm before the first paint (display: contents, so the wrapper adds no box).
//   <XpSeen id />     the exposure: once a visit, when the page that carries the test is drawn. Render it only where the test applies.
//   <XpRoot />        once in the root layout: counts a return (`back`). Buy clicks reach the kit from BuyClickTracker (xpBuy).
import { useEffect, type ReactNode } from "react";
import { usePathname } from "next/navigation";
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

export function XpSeen({ id, deep = false, gate }: { id: string; deep?: boolean; gate?: string }) {
  const path = usePathname();
  // With `deep` (a site-wide test in the root layout) it runs on every page of the visit, so the second page counts `deep`.
  const page = deep ? path : "";
  useEffect(() => {
    // `gate`: a localStorage key that must read "1" (th1: only browsers that met the test with no saved theme are exposed).
    if (gate) {
      try {
        if (window.localStorage.getItem(gate) !== "1") return;
      } catch {
        return;
      }
    }
    xpSeen(id, Date.now(), deep);
  }, [id, deep, page, gate]);
  return null;
}

/**
 * The exposure of a test whose arm is drawn inside a repeated server component (v1: the product tile): once in the root layout, it
 * counts a visit as soon as a page it draws carries the arm's markup ([data-xps^="<id>-"]), on load and after each navigation.
 */
export function XpSeenIf({ id }: { id: string }) {
  const path = usePathname();
  useEffect(() => {
    const look = () => {
      if (document.querySelector(`[data-xps^="${id}-"]`)) xpSeen(id);
    };
    look();
    // A client navigation can commit the path before the page's tiles (a loading state): look once more.
    const t = window.setTimeout(look, 1500);
    return () => window.clearTimeout(t);
  }, [id, path]);
  return null;
}

export function XpRoot() {
  useEffect(() => xpReturn(), []);
  return null;
}

/** For the sign-up forms: a price alert, a back-in-stock alert or the weekly email was taken. */
export const xpSignup = () => xpGoal("signup");
