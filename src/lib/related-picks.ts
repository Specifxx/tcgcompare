// Called with the same set and product kind in descending reference-price order.
// Prefer available offers across the catalogue. The tile still resolves local prices.
// Keep the two leading picks and include neighbours on either side of this item,
// so links reach the middle of a large set too. No extra reads of offer shards.
export function relatedPicks<T extends { id: number }>(ranked: readonly T[], current: number, available: (id: number) => boolean): T[] {
  const at = ranked.findIndex((x) => x.id === current);
  const peers = ranked.filter((x) => x.id !== current);
  const open = peers.filter((x) => available(x.id));
  const picks = new Map<number, T>();
  const add = (x: T) => { if (picks.size < 6) picks.set(x.id, x); };
  open.slice(0, 2).forEach(add);
  if (at >= 0 && open.length > 2) {
    const before = ranked.slice(0, at).reverse().find((x) => available(x.id));
    const after = ranked.slice(at + 1).find((x) => available(x.id));
    if (after) add(after);
    if (before) add(before);
  }
  open.forEach(add);
  peers.forEach(add);
  return [...picks.values()];
}
