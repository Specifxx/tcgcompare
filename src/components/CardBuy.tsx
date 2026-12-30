"use client";
// When the product page's prices were read. (Its "Best price now" box went on 2026-12-30, owner.)
import { useEffect, useState } from "react";
import { ago } from "@/lib/format";

/** "Prices checked 5 hours ago": relative in the browser, because the page
 *  around it is cached for hours; the exact time is in the tooltip. */
export function CheckedAgo({ at }: { at: string | null | undefined }) {
  const [text, setText] = useState<string | null>(null);
  useEffect(() => setText(ago(at)), [at]);
  if (!at) return null;
  return (
    <span className="text-xs text-muted" title={new Date(at).toUTCString()} suppressHydrationWarning>
      Prices checked {text ?? new Date(at).toISOString().slice(0, 10)}
    </span>
  );
}
