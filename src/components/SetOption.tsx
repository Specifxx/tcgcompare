"use client";

import Link from "@/components/Link";
import { money } from "@/lib/format";
import { CURRENCY } from "@/lib/site-types";
import type { Option } from "@/lib/set-option";
import { useMarket } from "./ClientPrefs";

export function SetOption({ options }: { options: Option[] }) {
  const { market } = useMarket();
  const item = options.find(x => x.market === market);
  if (!item) return null;
  return (
    <Link href={`/card/${item.slug}`} prefetch={false}
      className="mt-3 flex min-h-12 flex-wrap items-center justify-between gap-2 rounded-xl border border-line px-4 py-3 text-sm hover:border-brand">
      <span className="min-w-0 flex-1 basis-48">
        <span className="block text-xs text-muted">Another product from this set · {market}</span>
        <span className="font-semibold underline underline-offset-2">{item.name}</span>
      </span>
      <span className="tabular-nums">
        {item.preorder ? "Pre-order" : "Compare"} from {money(item.cents, CURRENCY[market])} →
        <span className="block text-xs text-muted">Before shipping</span>
      </span>
    </Link>
  );
}
