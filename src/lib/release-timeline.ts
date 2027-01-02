// The release calendar as a timeline (owner, 2027-01-02): what comes out, in date order, under its month. Pure; /releases draws it.
export interface Dated { date: string }
export interface TimelineMonth<T extends Dated> {
  /** The anchor: "february-2027". */
  id: string;
  /** "February 2027" */
  label: string;
  items: T[];
}

/** In date order, soonest first, or newest first for what is already out. */
export function inOrder<T extends Dated>(items: readonly T[], newestFirst = false): T[] {
  return [...items].sort((a, b) => (newestFirst ? -1 : 1) * a.date.localeCompare(b.date));
}

/** The items under their months, in the order given. */
export function timelineMonths<T extends Dated>(items: readonly T[]): TimelineMonth<T>[] {
  const out: TimelineMonth<T>[] = [];
  for (const item of items) {
    const label = new Date(`${item.date}T00:00:00Z`).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
    const last = out[out.length - 1];
    if (last?.label === label) last.items.push(item);
    else out.push({ id: label.toLowerCase().replace(" ", "-"), label, items: [item] });
  }
  return out;
}

/** "today", "tomorrow", "in 41 days", "yesterday", "12 days ago". */
export function relativeDay(date: string, today: string): string {
  const n = Math.round((Date.parse(date) - Date.parse(today)) / 86_400_000);
  if (n === 0) return "today";
  if (n === 1) return "tomorrow";
  if (n === -1) return "yesterday";
  return n > 0 ? `in ${n} days` : `${-n} days ago`;
}
