"use client";
// Counts a visit that saw the home page's layout (lib/home-layout.ts), once a visit; BuyClickTracker counts its buy clicks.
import { useEffect } from "react";
import { track } from "@vercel/analytics";
import { homeLayoutSeen } from "@/lib/home-layout";

export function HomeLayoutBeacon({ layout }: { layout: string }) {
  useEffect(() => homeLayoutSeen(layout, (n, p) => track(n, p)), [layout]);
  return null;
}
