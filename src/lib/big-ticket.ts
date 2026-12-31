// Big ticket sealed (owner, 2026-12-31: "we need a big push for big ticket items worth $600+ like cases and try to get the buy_clicks there and
// users to purchase those items"). The line is US$600 of the product's US price, so the same products are big in every market.
export const BIG_TICKET = 60_000;
export const isBig = (usCents: number | null | undefined): boolean => (usCents ?? 0) >= BIG_TICKET;
