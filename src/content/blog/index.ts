import type { Post } from "./types";
import { boxingDayDeals } from "./boxing-day-deals";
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
import { newTradingCardGames2027 } from "./new-trading-card-games-2027";
import { newTcgReleasesJanuary2027 } from "./new-tcg-releases-january-2027";
import { chromaticAscensionBoxPrice } from "./chromatic-ascension-booster-box-price";
import { swuHomeworldsPrices } from "./swu-homeworlds-prices";
import { digimonIgnitionOfXBoxPrice } from "./digimon-ignition-of-x-booster-box-price";
import { WHICH_PRODUCT_POSTS } from "./which-product-to-buy";
import { lastMinuteChristmasGifts } from "./last-minute-christmas-gifts";
// From BandaiCompare, merged here on 2026-11-26 (owner): its three evergreen guides keep their URLs' slugs.
import { post as unionArenaStars } from "./union-arena-stars";
import { post as bandaiCardNumbers } from "./card-numbers";
import { post as bandaiFakeCards } from "./fake-cards";
// From YGO Compare, merged here on 2026-12-09 (owner): its guides keep their slugs. YGO Compare is its own site again since
// 2026-12-18 and serves them too, but is hidden from Google since 2026-12-28 (one site per game), so these are the copies Google reads.
import { post as ygoWhereToBuy } from "./ygo/where-to-buy";
import { post as ygoCardValue } from "./ygo/card-value";
import { post as ygoEditions } from "./ygo/editions";
import { post as ygoRarities } from "./ygo/rarities";
import { post as ygoFakeCards } from "./ygo/fake-cards";
import { post as ygoGiftGuide } from "./ygo/gift-guide";
import { post as ygoGloriousVictors } from "./ygo/glorious-victors";
import { post as ygoMaestros } from "./ygo/magnificent-maestros";
import { post as ygoRarityCollection5 } from "./ygo/rarity-collection-5";
import { post as ygoReleaseSchedule } from "./ygo/release-schedule";
import { post as ygoImmortalPhoenixCards } from "./ygo/immortal-phoenix-card-list";
import { post as ygoImmortalPhoenix } from "./ygo/immortal-phoenix";
import { reachTheGodBoxPrice } from "./reach-the-god-booster-box-price";
import { gundamCasePrices } from "./gundam-booster-box-case-prices";

// A post here answers one question the day's prices answer, written around real numbers (tokens, lib/game-study.ts).
export const POSTS: Post[] = [newTradingCardGames2027, boxingDayDeals,
...WHICH_PRODUCT_POSTS, gundamCasePrices, reachTheGodBoxPrice, ygoImmortalPhoenixCards, ygoImmortalPhoenix, lastMinuteChristmasGifts, digimonIgnitionOfXBoxPrice, newTcgReleasesJanuary2027, chromaticAscensionBoxPrice, swuHomeworldsPrices, newTcgReleasesDecember2026, heavyHittersPrice, pokemonFlowingFistsPreorderPrices, boosterBoxCost, tcgplayerVsStores, swuCarbonitePrice, fabBoosterBoxPrices, pokemonDeltaReignPrices, magicStarTrekPrices, lorcanaHyperiaCityPrices, bandaiFakeCards, unionArenaStars, bandaiCardNumbers, ygoWhereToBuy, ygoCardValue, ygoEditions, ygoRarities, ygoFakeCards, ygoGiftGuide, ygoGloriousVictors, ygoMaestros, ygoRarityCollection5, ygoReleaseSchedule];
