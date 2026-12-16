import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { WatchesView } from "@/components/premium/WatchesView";
import { AlertPicks } from "@/components/premium/AlertPicks";
import { SITE } from "@/site.config";

const SITE_NAME = SITE.name;

// A member's own watches, drawn in their browser from RiftCompare's service. Private, so never indexed.
export const metadata: Metadata = { title: "My watched cards", robots: { index: false, follow: false } };

export default function WatchesPage() {
  return (
    <div className="page max-w-3xl py-12">
      <Breadcrumbs items={[{ name: "My watched cards" }]} />
      <h1 className="font-display text-3xl font-black mt-6">My watched cards</h1>
      <p className="mt-2 text-sm">
        <a className="underline" href="/collection">My collection</a>
      </p>
      <div className="mt-6">
        <WatchesView whenEmpty={<AlertPicks from="watches" />} />
      </div>
    </div>
  );
}
