// Long lists travel to the browser as one short line per item instead of an object with every key spelled out (DECISIONS.md, "The
// product lists"). TCGplayer's photos are all "<cdn>/product/<id>_400w.jpg", so only the id is sent.
const SEP = "^";
const CDN = /^https:\/\/tcgplayer-cdn\.tcgplayer\.com\/product\/(\d+)_400w\.jpg$/;

export const packLine = (parts: (string | null | undefined)[]): string => parts.map((v) => (v ?? "").replaceAll(SEP, " ")).join(SEP).replace(/\^+$/, "");
export const unpackLine = (line: string): string[] => line.split(SEP);
export const packPhoto = (url: string | null | undefined): string => (url ? url.replace(CDN, "$1") : "");
export const unpackPhoto = (v: string | undefined): string | null => (v ? (/^\d+$/.test(v) ? `https://tcgplayer-cdn.tcgplayer.com/product/${v}_400w.jpg` : v) : null);
