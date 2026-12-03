import type { Post } from "./types";

// One question the day's prices answer: what a booster box costs in each game. The table and the figures are tokens
// (lib/game-study.ts), so every number is today's TCGplayer US market price and the page stays true without an edit.
export const boosterBoxCost: Post = {
  slug: "how-much-does-a-booster-box-cost",
  title: "How Much Is a Booster Box? Every Game's Price Today",
  description: "How much a booster box costs in every card game today: the newest box in stock, its cheapest US store price, and why MSRP is rarely what you pay.",
  date: "2026-11-15",
  updated: "2026-12-03",
  keywords: ["how much is a booster box", "how much does a booster box cost", "how much do booster boxes cost", "booster box msrp", "booster box price", "booster box prices", "cheapest trading card game booster box", "most expensive booster box"],
  html: `
<p><strong>Short answer:</strong> a new booster box costs anywhere from about {{fact:buyBoxLowPrice}} ({{fact:buyBoxLowGame}}) to about {{fact:buyBoxHighPrice}} ({{fact:buyBoxHighGame}}) at a US store today, depending on the game, and the middle game's newest box costs about {{fact:buyBoxMedian}}. The table below gives the newest box in stock for each of {{fact:buyBoxGames}} games and the cheapest US store selling it, so you can see what you would actually pay right now, not a list price. Further down, each game's typical box across all its released sets shows whether that price is high or low for the game.</p>

<h2>What a booster box costs today, by game</h2>
<p>For each game, the newest standard booster box (no collector, premium or class-pack versions, no deck displays) that at least one US store has in stock today, the cheapest in-stock US store price for it, and TCGplayer's market price for comparison. Prices are US dollars from the stores themselves, never converted, and never eBay or Amazon. Click a box to see every store selling it.</p>
{{study:boxbuy}}
<p>If the store price is well above TCGplayer's market price, the box is usually new or in short supply; if it is below, stores are clearing stock and it may be a good time to buy.</p>

<h2>What is a booster box's MSRP?</h2>
<p>MSRP is the publisher's suggested retail price. It is only a suggestion: stores set their own prices, a popular set sells above it in its first weeks, and an older set can sell far above or below it once it is out of print. Not every publisher publishes one for every product, so we do not print an MSRP we have not confirmed. The figure that matters when you buy is the cheapest price a real store will sell it for today, which is what the table above shows. If a store advertises "at MSRP", compare it with the cheapest store and TCGplayer's market price on the box's page before you trust that it is a good deal.</p>

<h2>The typical booster box price in each game</h2>
<p>Across the {{fact:boxCount}} released booster boxes we price in {{fact:boxGames}} games, the typical box runs from about {{fact:cheapestMedian}} in {{fact:cheapestGame}} to about {{fact:dearestMedian}} in {{fact:dearestGame}}. This table uses TCGplayer's <em>market price</em>, the average of recent completed sales, for the standard booster box of every set that is already out: one per set, and never a starter or double-pack display, a case, or a premium, collector or class-pack version. A pre-order is left out because its price is a guess until stock lands. The last column is each game's newest box, usually the one you are shopping for. We show the median rather than the average because a few collector-grade boxes would drag an average well above what most people actually pay. Games with fewer than five priced boxes are left off rather than judged from a handful. Prices are US dollars and are never converted.</p>
{{study:boxes}}
<p>Click a game to see its boxes, or open any product for the stores selling it today. The table refreshes with the daily price import, so it will not say the same thing next month.</p>

<h2>Why the median hides a wide spread</h2>
<p>Read the cheapest and dearest columns before you trust any single figure. In the biggest games a "booster box" is not one product: Magic sells play, set and collector boxes at very different prices, and a game's older sets can be worth many times their original cost once they go out of print. A game's median tells you where a typical box sits, not what the box you are looking at should cost. For that, compare the one you want against its own TCGplayer market price, which every product page shows beside the stores.</p>

<h2>A box is not a price per pack</h2>
<p>Packs per box differ between games, and sometimes between products in the same game, so a cheap box is not automatically cheap per pack. If you are comparing games on value, check the pack count on the product before comparing totals. We do not publish a per-pack figure on this page because we would only be guessing at counts we have not verified for every box.</p>

<h2>How to pay less for the same box</h2>
<ul>
<li><strong>Check TCGplayer's market price first.</strong> It is the benchmark most sellers price against. A store above it needs a reason such as local stock, free delivery or a rare reprint.</li>
<li><strong>Compare stores in your own region.</strong> Delivery and import fees can erase a lower sticker price, so the cheapest row for a buyer in Sydney is not the cheapest for one in Chicago. Each product page shows stores for your market.</li>
<li><strong>Look at cases for a game you buy often.</strong> Cases usually cost more in total but can lower the price per box. The <a href="/games">game hubs</a> list a game's cases beside its boxes.</li>
<li><strong>Time your purchase.</strong> Sealed prices tend to be firmest just before a set rotates out of print and softest right after a big print run lands. Our <a href="/black-friday">Black Friday</a> page tracks the sale weeks.</li>
</ul>

<h2>Where to go next</h2>
<p>Browse every <a href="/sealed/booster-box">booster box we track</a>, search a specific set in <a href="/sets">sets</a>, or paste a store's link into <a href="/tools/is-this-a-good-price">Is this a good price?</a> to see how it compares with every store we read. To see how often stores beat TCGplayer in each game, read <a href="/blog/is-tcgplayer-cheapest-for-sealed-product">Is TCGplayer the cheapest place to buy sealed product?</a></p>
`,
  faq: [
    { q: "How much is a booster box?", a: "It depends on the game. At US stores today the newest booster box in stock runs from about {{fact:buyBoxLowPrice}} ({{fact:buyBoxLowGame}}) to about {{fact:buyBoxHighPrice}} ({{fact:buyBoxHighGame}}). Across all released sets, the typical box is about {{fact:cheapestMedian}} in the cheapest game and {{fact:dearestMedian}} in the dearest." },
    { q: "What is the MSRP of a booster box?", a: "MSRP is the publisher's suggested retail price, and stores are free to charge more or less. We only show prices real stores charge today, because that is what you can actually pay. Each box's page lists every store selling it beside TCGplayer's market price." },
    { q: "Which trading card game has the cheapest booster boxes?", a: "{{fact:cheapestGame}} has the lowest median booster box price of the games we track ({{fact:cheapestMedian}}), and {{fact:dearestGame}} has the highest ({{fact:dearestMedian}})." },
    { q: "Is TCGplayer's market price the real price?", a: "It is the average of recent completed sales, so it tracks what boxes have actually sold for. It is a benchmark, not a guarantee: a store can sell the same box above or below it." },
  ],
};
