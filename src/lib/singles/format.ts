// The singles pages' own formatting (from Specifxx/tcgsinglesdb lib/format.ts): US$ amounts, dates, card photos and paths.
export function usd(cents: number): string {
  return `US$${(cents / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}
export function shortDate(day: string): string {
  const d = new Date(`${day.slice(0, 10)}T00:00:00Z`);
  return Number.isNaN(d.getTime()) ? day : d.toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}
/** TCGplayer's own photo of the card, hotlinked. */
export function cardImage(id: number, size: 200 | 400 | 1000 = 200): string {
  return size === 1000 ? `https://tcgplayer-cdn.tcgplayer.com/product/${id}_in_1000x1000.jpg` : `https://tcgplayer-cdn.tcgplayer.com/product/${id}_${size}w.jpg`;
}
/** Every singles URL lives under /singles (frozen since 2026-12-01: /singles/<game>/<set>/<card>). */
export const SINGLES = "/singles";
export const gamePath = (game: string) => `${SINGLES}/${game}`;
export const setPath = (game: string, set: string) => `${SINGLES}/${game}/${set}`;
export const cardPath = (game: string, set: string, card: string) => `${SINGLES}/${game}/${set}/${card}`;
/** A game's name short enough for a chip: "Magic: The Gathering" -> "Magic". */
export const gameChip = (name: string) => name.split(":")[0].replace(/ (Official )?(Trading )?Card Game$/i, "").replace(/ OFFICIAL CARD GAME$/, "").trim();
