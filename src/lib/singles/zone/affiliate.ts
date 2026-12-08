// The TCGplayer Impact link the moved /singles/out/tcgplayer redirect sends people through (from Specifxx/tcgsinglesdb
// lib/affiliate.ts, 2026-12-08). Cached singles pages and old links still point at /singles/out/tcgplayer.
export const TCGPLAYER_IMPACT_LINK = process.env.NEXT_PUBLIC_TCGPLAYER_IMPACT_LINK || "https://partner.tcgplayer.com/c/7385758/1780961/21018";
export function impactUrl(plainTcgplayerUrl: string, sharedId: string): string {
  return `${TCGPLAYER_IMPACT_LINK}?u=${encodeURIComponent(plainTcgplayerUrl)}&sharedid=${encodeURIComponent(sharedId)}`;
}
