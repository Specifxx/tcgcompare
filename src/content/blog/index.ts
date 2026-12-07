import type { Post } from "./types";
import { boosterBoxCost } from "./booster-box-cost";
import { tcgplayerVsStores } from "./tcgplayer-vs-stores";
import { swuCarbonitePrice } from "./swu-carbonite-price";
import { fabBoosterBoxPrices } from "./fab-booster-box-prices";
import { pokemonDeltaReignPrices } from "./pokemon-delta-reign-prices";
import { magicStarTrekPrices } from "./magic-star-trek-prices";
import { lorcanaHyperiaCityPrices } from "./lorcana-hyperia-city-prices";
import { heavyHittersPrice } from "./heavy-hitters-price";
import { pokemonFlowingFistsPreorderPrices } from "./pokemon-flowing-fists-preorder-prices";
import { newTcgReleasesDecember2026 } from "./new-tcg-releases-december-2026";
import { newTcgReleasesJanuary2027 } from "./new-tcg-releases-january-2027";
import { chromaticAscensionBoxPrice } from "./chromatic-ascension-booster-box-price";
import { swuHomeworldsPrices } from "./swu-homeworlds-prices";
import { WHICH_PRODUCT_POSTS } from "./which-product-to-buy";
// From BandaiCompare, merged here on 2026-11-26 (owner): its three evergreen guides keep their URLs' slugs.
import { post as unionArenaStars } from "./union-arena-stars";
import { post as bandaiCardNumbers } from "./card-numbers";
import { post as bandaiFakeCards } from "./fake-cards";

// A post here answers one question the day's prices answer, written around real numbers (tokens, lib/game-study.ts).
export const POSTS: Post[] = [...WHICH_PRODUCT_POSTS, newTcgReleasesJanuary2027, chromaticAscensionBoxPrice, swuHomeworldsPrices, newTcgReleasesDecember2026, heavyHittersPrice, pokemonFlowingFistsPreorderPrices, boosterBoxCost, tcgplayerVsStores, swuCarbonitePrice, fabBoosterBoxPrices, pokemonDeltaReignPrices, magicStarTrekPrices, lorcanaHyperiaCityPrices, bandaiFakeCards, unionArenaStars, bandaiCardNumbers];
