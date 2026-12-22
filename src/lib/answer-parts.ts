// The pieces of an answer line (lib/answer-lines.ts writes them on the server, components/AnswerLine.tsx draws them in the browser).
// Apart from the writers, so a page's scripts never carry the store list those need.
import type { Market } from "@/lib/site-types";

/** Words, a price (drawn in ink) or the day the prices were read. */
export type Part = string | { price: string } | { date: string };
export type MarketLines = Partial<Record<Market, Part[]>>;
export const partsText = (parts: readonly Part[]): string => parts.map((p) => (typeof p === "string" ? p : "price" in p ? p.price : p.date)).join("");
