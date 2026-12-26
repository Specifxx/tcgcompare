import type { Metadata } from "next";
import { BoxingLanding } from "@/components/boxing/BoxingLanding";
import "@/components/boxing/boxing.css";
import { withLivePrices, type BoxingItem } from "@/components/boxing/types";
import { SaleSeasonPage, saleMetadata } from "@/components/SaleSeasonPage";
import content from "@/content/boxing-day.json";
import { lowestByMarket } from "@/lib/alert-feed";
import { priceOf, productBySlug } from "@/lib/data";
import { canon } from "@/lib/site";
import type { Market } from "@/lib/site-types";

// One URL kept every year (DECISIONS.md, "Seasonal sale pages"). Rebuilt daily from the day's prices. It opens with every region's Boxing
// Day prices beside Black Friday's (components/boxing, owner 2026-12-26), and its link picture says Boxing Day.
export const revalidate = 86400;

const ITEMS = content.items as unknown as BoxingItem[];
const PICTURE = { url: "/bd26/share.jpg", width: 1200, height: 630, alt: `${content.game} on Boxing Day: today against Black Friday` };

export const generateMetadata = (): Metadata => ({ ...saleMetadata("boxing-day"), ...canon("/boxing-day", PICTURE) });

const lowestToday = (slug: string, r: string): number | null => {
  const p = productBySlug(slug);
  const cents = p && lowestByMarket(priceOf(p.id).offers)[r as Market];
  return cents ? cents / 100 : null;
};

export default function Page() {
  return (
    <SaleSeasonPage
      slug="boxing-day"
      lead={
        <BoxingLanding
          game={content.game}
          items={withLivePrices(ITEMS, lowestToday)}
          poster={content.poster}
          lights={content.lights as [string, string, string]}
          href={(i, r) => `/card/${i.slug}?m=${r}`}
        />
      }
    />
  );
}
