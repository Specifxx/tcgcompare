// What the plan page, the Premium menu and the Gold tools say on THIS site (lib/plans.ts holds what every site shares).
// Only what really ships is listed.
import { SITE } from "@/site.config";
import type { CompareGroup, PlanFeature } from "./plans";

export const PLAN_SITE = {
  key: "tcgprices",
  name: SITE.name,
  headline: "Know when to buy, and when to wait",
  subline: "Price alerts, full price history and daily market tools for sealed trading cards, built from the real prices of independent stores.",
  plansHref: "/premium",
  toolHref: (id: string, _region?: string) => `/premium/${id}`,
  dataUrl: (market: string) => `/api/gold/${market}`,
  /** Links here are the same in every market: the browser picks the prices. */
  itemHref: (href: string, _region?: string) => href,
  kinds: ["sealed"] as const,
  silver: [
    { name: "Full Price History", line: "Every price we have on record, not just the last 7 days", icon: "chart", href: "" },
    { name: "Price Alerts", line: "200 products watched, an email when one drops", icon: "bell", href: "/watches" },
    { name: "Watch List", line: "Every alert you set, with the lowest price now", icon: "box", href: "/watches" },
    { name: "Under-Market Filter", line: "Only what is 10% or 20% below market", icon: "tag", href: "/sealed" },
    { name: "Saved Views", line: "Your favourite filters, one tap away", icon: "pulse", href: "/sealed" },
  ] satisfies PlanFeature[] as PlanFeature[],
  bullets: {
    bronze: ["Compare prices at every store", "Your collection, valued today", "25 price alerts", "Top rows of every Premium tool"],
    silver: ["Full price history on every product", "200 price alerts, one email each", "A watch list on every device", "Under-market filters and saved views", "No pop-up ads"],
    gold: ["Everything in Silver", "Every price move, by day, week or month", "What is selling out, and what is at its lowest", "Stores priced well below the rest", "CSV download of every list"],
    diamond: ["Everything in Gold", "Your prices ranked against every rival", "Stock Gaps: what you should be selling", "Refreshed after every price import", "Verified mark on your store"],
  },
  compare: [
    {
      title: "Prices and alerts",
      rows: [
        { name: "Compare prices at every store", cells: [true, true, true, true] },
        { name: "Price history", cells: ["7 days", "Full", "Full", "Full"] },
        { name: "Deals and price moves", cells: [true, true, true, true] },
        { name: "Price alerts", cells: ["25", "200", "200", "200"] },
        { name: "Watch list", cells: [false, true, true, true] },
        { name: "No pop-up ads", cells: [false, true, true, true] },
      ],
    },
    {
      title: "Buying and collecting",
      rows: [
        { name: "Advanced filters", cells: [false, true, true, true] },
        { name: "Saved views", cells: [false, true, true, true] },
        { name: "Collection value history", cells: ["60 days", "A year", "A year", "A year"] },
      ],
    },
  ] as CompareGroup[],
};
