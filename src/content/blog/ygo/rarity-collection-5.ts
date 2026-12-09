import type { Post } from "../types";

// Trend guide batch, 7 Dec 2026: the Rarity Collection 5 booster box is the most-clicked product on the site this week by a wide
// margin (data/demand.json) and had no guide. The tables are live ({{sealed:SETID}}, {{price:ID}}, lib/post-render.ts); the only
// fixed fact is TCGplayer's listed release date. No contents, pack counts or pull rates are claimed: we have no source here.
export const post: Post = {
  slug: "rarity-collection-5-booster-box-price",
  title: "Rarity Collection 5 booster box price: box, mini box or packs?",
  description: "What the Rarity Collection 5 booster box, the retail mini box and a pack cost today at the cheapest store and on TCGplayer, and how to pick between them.",
  date: "2026-12-07",
  keywords: ["rarity collection 5 booster box", "rarity collection 5 booster box price", "rarity collection 5 price", "rarity collection 5 mini booster box", "rarity collection 5 pack price", "where to buy rarity collection 5"],
  html: `
<p>Rarity Collection 5 is the box our visitors compare most this week. It comes three ways: the full booster box, a retail-exclusive mini booster box, and loose packs. On TCGplayer's market price today the booster box is <b>{{price:668522}}</b>, the mini box <b>{{price:694075}}</b> and a pack <b>{{price:668523}}</b>. This page shows the cheapest store for each and how to decide which one to buy.</p>

<h2>What Rarity Collection 5 costs today</h2>
<p>TCGplayer's market price (recent US sales) and the cheapest in-stock store listing we found for each product. The table is rebuilt from every day's prices, so it is today's price whenever you read this. Switch the market at the top of the page for stores in your own country and currency.</p>
{{sealed:24555}}
<p>Open {{card:668522}} for every store and TCGplayer side by side, cheapest in stock first.</p>

<h2>Box, mini box or packs: which to buy</h2>
<ul>
<li><b>The full booster box</b> is for opening a lot at once. Work out its price per pack from the pack count printed on the store's listing, then compare that with the cheapest loose pack in the table. If loose packs are cheaper per pack, the box only saves you the hunt.</li>
<li><b>The mini booster box</b> is a retail-exclusive, smaller box. It costs less in total, but check its price per pack the same way: a smaller box is not always the cheaper way to buy the same packs.</li>
<li><b>Loose packs</b> are the way to try the set or to top up. Fewer stores sell them singly, so the cheapest pack can be at a store that charges more to ship.</li>
<li><b>If you want one particular card,</b> buy the single. A reprint set is full of cards that already exist in other printings, and a pack is a lottery.</li>
</ul>

<h2>Is the price fair right now?</h2>
<p>Rarity Collection 5 came out in April 2026 (TCGplayer lists 17 April), so it is past its launch rush and stores can price it very differently from one another. That is when comparing pays: look at the gap between the cheapest store in the table and the market price. A trusted store well under the market price is a fair buy; a store far over it is charging for convenience. Happy to wait? Set a <a href="/tools/deal-finder">Deal Finder</a> check on the box.</p>

<h2>Before you buy</h2>
<ol>
<li><b>Count the shipping.</b> Our prices are item prices before shipping, so compare stores in your own market.</li>
<li><b>Check which box the listing is.</b> The full box and the mini box have similar names and very different prices.</li>
<li><b>Check it is the English TCG product,</b> and that the box is factory sealed. Our <a href="/blog/how-to-spot-fake-yu-gi-oh-cards">guide to spotting fake cards</a> covers what to look for.</li>
</ol>
<p>Newer sets are in our <a href="/blog/glorious-victors-booster-box-price">Glorious Victors price guide</a>, and every box we track is on the <a href="/games/yugioh/booster-box">booster box page</a>.</p>
`,
  faq: [
    { q: "How much is a Rarity Collection 5 booster box?", a: "TCGplayer's market price today is {{price:668522}}. The table on this page shows the cheapest in-stock store price today, in your own currency." },
    { q: "How much is the Rarity Collection 5 mini booster box?", a: "{{price:694075}} on TCGplayer's market price today. It is a retail-exclusive, smaller box." },
    { q: "When did Rarity Collection 5 come out?", a: "April 2026; TCGplayer lists 17 April 2026." },
  ],
};
