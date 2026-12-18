// Guide thumbnails show real products and cards (owner, 2026-12-17: "thumbnails should feature actual products and characters"):
// up to three TCGplayer product photos per post, hotlinked (images are TCGplayer's own, never copied). Ids are TCGplayer product ids
// from the catalogue. EVERY post needs an entry (owner, 2026-12-18: "all the guides we output have an image thumbnail of an actual
// product or card"); tests/blog-photos.test.ts fails a post without one. The first photo is also the post's link preview (og:image).
export const BLOG_PHOTOS: Record<string, number[]> = {
  "how-much-does-a-booster-box-cost": [712094, 707521, 729782],
  "union-arena-fusion-world-digimon-card-numbers": [729782, 737881, 714850],
  "dragon-ball-chromatic-ascension-booster-box-price": [710675, 710676],
  "digimon-ignition-of-x-booster-box-price": [714850, 714851, 714848],
  "flesh-and-blood-booster-box-prices-by-set": [707521, 707522],
  "how-to-spot-fake-digimon-union-arena-fusion-world-cards": [714850, 729782, 737881],
  "heavy-hitters-price": [668632, 529698],
  "last-minute-trading-card-gifts-christmas-2026": [712102, 712097, 735366],
  "lorcana-hyperia-city-sealed-prices": [706239, 706243, 717854],
  "magic-star-trek-sealed-prices": [706142, 706150, 706167],
  "new-tcg-releases-december-2026": [712094, 710675, 714850],
  "new-tcg-releases-january-2027": [735044, 723333],
  "pokemon-delta-reign-sealed-prices": [712094, 712102, 712097],
  "pokemon-flowing-fists-preorder-prices": [735044, 735049, 735055],
  "reach-the-god-booster-box-price": [707521, 707522],
  "star-wars-unlimited-carbonite-edition-price": [710966, 710968],
  "star-wars-unlimited-homeworlds-prices": [710963, 710966, 710968],
  "is-tcgplayer-cheapest-for-sealed-product": [712094, 707521, 706239],
  "union-arena-star-rarities-explained": [729782, 737881, 714370],
  "which-flesh-and-blood-product-to-buy": [707521, 707522],
  "which-star-wars-unlimited-product-to-buy": [710963, 710966, 735366],
  "which-weiss-schwarz-product-to-buy": [551654, 551655],
  "which-digimon-card-game-product-to-buy": [714850, 563806, 671788],
  "which-union-arena-product-to-buy": [729782, 737881, 714370],
  "immortal-phoenix-pre-order-price": [736402, 736403],
  "glorious-victors-booster-box-price": [713238, 713237],
  "rarity-collection-5-booster-box-price": [668522, 694075, 668523],
  "magnificent-maestros-price": [711214, 715296],
  "how-to-spot-fake-yu-gi-oh-cards": [668522, 605103],
  "yu-gi-oh-gift-guide": [544442, 477987, 713238],
  "where-to-buy-yu-gi-oh-cards-cheapest": [713238, 668522, 711214],
  "how-much-are-my-yu-gi-oh-cards-worth": [477987, 668522],
  "yu-gi-oh-1st-edition-vs-unlimited": [713238, 658868],
  "yu-gi-oh-rarities-explained": [668522, 605103],
  "yu-gi-oh-tcg-release-schedule-late-2026": [711214, 713238, 736402],
};

export function blogPhotoUrls(slug: string): string[] {
  return (BLOG_PHOTOS[slug] ?? []).map((id) => `https://tcgplayer-cdn.tcgplayer.com/product/${id}_in_1000x1000.jpg`);
}

/** The post's link preview: its first real product photo (TCGplayer's 1000×1000), never a drawn cover. */
export function blogOgPhoto(slug: string): string | undefined {
  return blogPhotoUrls(slug)[0];
}
