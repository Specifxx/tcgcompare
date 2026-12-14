import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { canon } from "@/lib/site";
import { BOX_INDEX_PATH } from "@/lib/box-index";
import { boxEditions } from "@/lib/box-index-store";
import { BoxIndexEdition, lede } from "@/components/box-index/BoxIndexEdition";

// The Booster Box Index (lib/box-index.ts): the stable URL press links to, showing the latest frozen edition. No edition
// yet is a 404, never a thin page.
export const revalidate = 86400;

export function generateMetadata(): Metadata {
  const e = boxEditions()[0];
  if (!e) return {};
  return { title: "Booster Box Index: what the same box costs in 7 countries", description: lede(e), ...canon(BOX_INDEX_PATH) };
}

export default function BoxIndexHub() {
  const [e, ...older] = boxEditions();
  if (!e) notFound();
  return <BoxIndexEdition e={e} latest older={older} />;
}
