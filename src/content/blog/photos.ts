// Guide thumbnails show real products and cards (owner, 2026-12-17: "thumbnails should feature actual products and characters"):
// up to three TCGplayer product photos per post, hotlinked (images are TCGplayer's own, never copied). Ids are TCGplayer product ids
// from the catalogue. EVERY post needs an entry (owner, 2026-12-18: "all the guides we output have an image thumbnail of an actual
// product or card"); tests/blog-photos.test.ts fails a post without one. The first photo is also the post's link preview (og:image).
// Pick a product the catalogue has a picture for: TCGplayer lists many pre-orders and some new boxes without one, and its address then
// answers 403 (22 Dec 2026: 12 posts showed a broken picture). For a set whose box has none yet, use its own cards.
export const BLOG_PHOTOS: Record<string, number[]> = {
  "boxing-day-tcg-deals-2026": [712094, 706138, 707521],
  "gundam-booster-box-case-prices": [710653, 693104, 682303],
  "how-much-does-a-booster-box-cost": [712094, 707521, 706138],
  "union-arena-fusion-world-digimon-card-numbers": [715369, 702624, 684088],
  "dragon-ball-chromatic-ascension-booster-box-price": [710675, 710676],
  "digimon-ignition-of-x-booster-box-price": [735281, 735280, 735284],
  "flesh-and-blood-booster-box-prices-by-set": [723448, 705070, 682814],
  "how-to-spot-fake-digimon-union-arena-fusion-world-cards": [734290, 735528, 711455],
  "heavy-hitters-price": [668632, 529698],
  "last-minute-trading-card-gifts-christmas-2026": [704143, 719729, 714486],
  "lorcana-hyperia-city-sealed-prices": [706239, 706243, 717854],
  "magic-star-trek-sealed-prices": [706142, 706150, 706167],
  "new-tcg-releases-december-2026": [712094, 710675, 707521],
  "new-tcg-releases-january-2027": [735045, 723333],
  "pokemon-delta-reign-sealed-prices": [712094, 712102, 712097],
  "pokemon-flowing-fists-preorder-prices": [735045, 735050, 735066],
  "reach-the-god-booster-box-price": [707521, 707522],
  "new-trading-card-games-2027": [635368, 619072, 714495],
  "star-wars-unlimited-carbonite-edition-price": [710966, 710968],
  "star-wars-unlimited-homeworlds-prices": [710963, 710966, 710968],
  "is-tcgplayer-cheapest-for-sealed-product": [712094, 707521, 706239],
  "union-arena-star-rarities-explained": [715369, 715368, 714370],
  "which-flesh-and-blood-product-to-buy": [705070, 706588, 711011],
  "which-star-wars-unlimited-product-to-buy": [710961, 710966, 722768],
  "which-weiss-schwarz-product-to-buy": [551654, 551655],
  "which-digimon-card-game-product-to-buy": [711381, 730029, 671788],
  "which-union-arena-product-to-buy": [714370, 696143, 704492],
  "immortal-phoenix-card-list": [736403, 736402],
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
