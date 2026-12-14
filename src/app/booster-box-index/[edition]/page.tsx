import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { canon } from "@/lib/site";
import { BOX_INDEX_PATH } from "@/lib/box-index";
import { boxEditionById, boxEditions } from "@/lib/box-index-store";
import { BoxIndexEdition, lede } from "@/components/box-index/BoxIndexEdition";

// One frozen edition of the Booster Box Index. The latest one's canonical is the hub (/booster-box-index), which shows it.
export const revalidate = 86400;
export const dynamicParams = false;
export const generateStaticParams = () => boxEditions().map((e) => ({ edition: e.id }));

export function generateMetadata({ params }: { params: { edition: string } }): Metadata {
  const e = boxEditionById(params.edition);
  if (!e) return {};
  const latest = boxEditions()[0]?.id === e.id;
  return { title: `${e.title}: booster box prices in 7 countries`, description: lede(e), ...canon(latest ? BOX_INDEX_PATH : `${BOX_INDEX_PATH}/${e.id}`) };
}

export default function BoxIndexEditionPage({ params }: { params: { edition: string } }) {
  const e = boxEditionById(params.edition);
  if (!e) notFound();
  const all = boxEditions();
  return <BoxIndexEdition e={e} latest={all[0]?.id === e.id} older={all.filter((o) => o.id !== e.id)} />;
}
