"use client";
import { partsText, type MarketLines } from "@/lib/answer-parts";
import { useMarket } from "./ClientPrefs";

/**
 * The first line under a page's heading (lib/answer-lines.ts): today's answer. It comes straight after the h1 in the HTML, because an
 * assistant's index keeps about 200 characters from there. The HTML carries the US line; a visitor elsewhere sees their own market's.
 * The longest of the lines keeps its place (`.answer-line` in globals.css) and a new line is a new element (`key`), so that switch moves
 * nothing on the page.
 */
export function AnswerLine({ lines, tail, className = "mt-3 max-w-3xl" }: { lines: MarketLines; tail?: string; className?: string }) {
  const { market } = useMarket();
  const parts = lines[market] ?? lines.US;
  if (!parts?.length) return null;
  const longest = Object.values(lines).reduce((a, b) => (partsText(b).length > partsText(a).length ? b : a));
  const end = tail ? ` ${tail}` : "";
  return (
    <p className={`answer-line ${className}`} data-answer="" data-hold={partsText(longest) + end}>
      <span key={market}>
        {parts.map((p, i) =>
          typeof p === "string" ? (
            p
          ) : "price" in p ? (
            <strong key={i} className="tabular text-ink">
              {p.price}
            </strong>
          ) : (
            <span key={i} data-checked-date="">
              {p.date}
            </span>
          ),
        )}
        {end}
      </span>
    </p>
  );
}
