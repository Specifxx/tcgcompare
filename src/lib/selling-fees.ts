// Standard US seller fees, October 2026 (estimates; marketplaces change them):
//  TCGplayer: 10.75% marketplace commission + payment processing 2.5% + $0.30
//  eBay (Collectible Card Games): 13.25% final value fee on the total incl.
//  shipping (up to $7,500, 2.35% above) + $0.40 per order.
// Cents in, cents out. Used by the calculator and by the page's worked answer.
export function tcgplayerFeeCents(priceCents: number, shipCents: number): number {
  const t = priceCents + shipCents;
  return Math.round(t * 0.1075 + t * 0.025 + 30);
}

export function ebayFeeCents(priceCents: number, shipCents: number): number {
  const t = priceCents + shipCents;
  return Math.round(Math.min(t, 750000) * 0.1325 + Math.max(0, t - 750000) * 0.0235 + 40);
}

/** The sale price at which both fees are equal (fixed fees differ, rates differ): below it eBay costs less. */
export function keepCents(priceCents: number, shipCents: number) {
  const t = priceCents + shipCents;
  return { tcgplayer: t - tcgplayerFeeCents(priceCents, shipCents), ebay: t - ebayFeeCents(priceCents, shipCents) };
}
