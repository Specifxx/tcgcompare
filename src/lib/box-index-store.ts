// Reads the frozen editions of the Booster Box Index (lib/box-index.ts) from data/box-index/<yyyy-mm>.json. Pages read only these files.
import fs from "node:fs";
import path from "node:path";
import type { BoxEdition } from "./box-index";

const DIR = path.join(process.cwd(), "data", "box-index");
let cache: BoxEdition[] | null = null;

/** Every published edition, newest first. */
export function boxEditions(): BoxEdition[] {
  if (cache) return cache;
  let files: string[] = [];
  try { files = fs.readdirSync(DIR).filter((f) => /^\d{4}-\d{2}\.json$/.test(f)); } catch { /* none yet */ }
  cache = files
    .map((f) => JSON.parse(fs.readFileSync(path.join(DIR, f), "utf8")) as BoxEdition)
    .filter((e) => e.v === 1 && e.boxes.length > 0)
    .sort((a, b) => b.id.localeCompare(a.id));
  return cache;
}

export const boxEditionById = (id: string) => boxEditions().find((e) => e.id === id) ?? null;
