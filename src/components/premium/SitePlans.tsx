"use client";

import { useMarket } from "@/components/ClientPrefs";
import { MemberPlans } from "@/components/plans/MemberPlans";

/** /premium on this site: the shared plan page, for the visitor's own market. */
export function SitePlans() {
  return <MemberPlans region={useMarket().market} views={[{ href: "/watches", label: "My watches" }]} />;
}
