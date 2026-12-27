import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ToolSwitch } from "@/components/premium/ToolSwitch";
import { readGold } from "@/lib/gold-file";
import { previewOf } from "@/lib/gold-tools";
import { toolById } from "@/lib/plans";
import { SITE_URL } from "@/lib/site";
import { MARKETS } from "@/lib/site-types";
import { SITE } from "@/site.config";

// /premium/<tool>: the Gold and Diamond tools (owner, 2026-12-25; DECISIONS.md). The page carries each market's first rows only; a
// member's browser loads the rest (ToolPage). Noindex: tools, not search pages.
export const dynamic = "force-dynamic"; // one CDN copy per URL (next.config.js CDN_PAGES), never ISR

type Props = { params: { tool: string } };

export function generateMetadata({ params }: Props): Metadata {
  const t = toolById(params.tool);
  if (!t) return {};
  return {
    title: { absolute: `${t.name}: ${t.line} | ${SITE.name}` },
    description: `${t.intro} From independent stores' daily prices.`,
    robots: { index: false, follow: true },
    alternates: { canonical: `${SITE_URL}/premium/${t.id}` },
  };
}

export default function GoldToolPage({ params }: Props) {
  const t = toolById(params.tool);
  if (!t) notFound();
  const markets = Object.fromEntries(MARKETS.flatMap((m) => {
    const f = readGold(m);
    return f ? [[m, { preview: previewOf(t.id, f), through: f.through }]] : [];
  }));
  return <ToolSwitch id={t.id} markets={markets} />;
}
