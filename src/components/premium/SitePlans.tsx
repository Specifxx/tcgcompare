"use client";

import { useMarket } from "@/components/ClientPrefs";
import { MemberPlans } from "@/components/plans/MemberPlans";

/** /premium on this site: the shared plan page, for the visitor's own market. */
export function SitePlans({ photos }: { photos: { src: string; name: string }[] }) {
  return <MemberPlans photos={photos} region={useMarket().market} views={[{ href: "/watches", label: "My watches" }]} />;
}
