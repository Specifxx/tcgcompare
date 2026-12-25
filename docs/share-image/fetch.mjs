// Saves the photos of the products in sites.json, without the white around them (README.md).
import { mkdirSync, readFileSync } from "node:fs";
import sharp from "sharp";

const at = (f) => new URL(f, import.meta.url);
const load = async (url) => {
  const res = await fetch(url, { headers: { accept: "image/jpeg,image/png" }, signal: AbortSignal.timeout(15_000) }).catch(() => null);
  return res?.ok ? Buffer.from(await res.arrayBuffer()) : null;
};

/** A shop's own photo, 1,000 px wide where its server can size it (Shopify). */
const shopPhoto = (address) => {
  const url = new URL(address);
  url.searchParams.set("width", "1000");
  return load(url);
};

mkdirSync(at("photos"), { recursive: true });
const products = new Map(JSON.parse(readFileSync(at("sites.json"), "utf8")).flatMap((s) => s.items.map((i) => [i.ref, i.photo])));
for (const [ref, photo] of products) {
  // TCGplayer keeps a 1,000 px copy of most photos and a 400 px copy of every photo.
  const image = photo
    ? await shopPhoto(photo)
    : (await load(`https://tcgplayer-cdn.tcgplayer.com/product/${ref}_in_1000x1000.jpg`)) ?? (await load(`https://tcgplayer-cdn.tcgplayer.com/product/${ref}_400w.jpg`));
  if (!image) throw new Error(`No photo of ${ref}`);
  const flat = await sharp(image).flatten({ background: "#ffffff" }).toBuffer();
  const trimmed = await sharp(flat).trim({ background: "#ffffff", threshold: 14 }).toBuffer();
  await sharp(trimmed).resize({ height: 760, withoutEnlargement: true }).jpeg({ quality: 92, chromaSubsampling: "4:4:4" }).toFile(at(`photos/${ref}.jpg`).pathname);
}
console.log(`${products.size} photos saved`);
