import { adKind } from "@/lib/ad-lineup";

/** A small "Case" on an ad's photo: names are cut short there, and a case at a case's price must not read as a dear box (2026-12-31). */
export function CaseTag({ name }: { name: string }) {
  if (adKind(name)?.tier !== "case") return null;
  return <span className="case-tag">Case</span>;
}
