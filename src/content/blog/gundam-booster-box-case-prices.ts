import type { Post } from "./types";

// 2026-12-29 (owner: "we must do more and capture the market for Gundam"). The question no other page answers with live prices: what a
// Gundam case costs per box, set by set, and when it beats single boxes. Every price is a token over the daily import. 12 boxes a case and
// 24 packs of 12 cards a box are the shops' own listings (Flip Side Gaming, Pastimes, Miniature Market); release days are TCGplayer's.
export const gundamCasePrices: Post = {
  slug: "gundam-booster-box-case-prices",
  title: "Gundam Booster Box Case Prices: Every Set, per Box",
  description: "What a sealed case of 12 Gundam Card Game booster boxes costs today for every set, the price per box, and whether a case beats buying single boxes.",
  date: "2026-12-29",
  keywords: ["gundam booster box case", "gundam card game case price", "gundam tcg case", "stardust trails case", "blazing fist case", "eternal nexus case", "gundam sealed case", "how many boxes in a gundam case"],
  html: `
<p>{{caseanswer:gun}} The table shows every set, so you can see where the case is the better buy and where single boxes are.</p>

{{figure:710653}}

<h2>Gundam case prices today, set by set</h2>
{{study:cases:gun}}
<p>Each price is the lowest one you can order in the US today, from a store or from TCGplayer, before shipping and tax. The set name opens every seller we track for that case, in your own currency.</p>

<h2>How many boxes are in a Gundam case?</h2>
<p><strong>12 booster boxes.</strong> Shops list the main sets' sealed cases as 12 boxes, with 24 packs in a box and 12 cards in a pack: 288 packs in all. A Deck Build Box case is a different product, so read its listing before you compare it.</p>

<h2>When a case is the better buy</h2>
<ul>
<li><strong>The case is cheaper per box</strong> in the table above, and you want all 12.</li>
<li><strong>Single boxes are hard to find.</strong> If only one or two shops have a box, filling an order of 12 can cost more than the case.</li>
<li><strong>You want it unopened.</strong> A case in its factory carton shows nobody has been through the boxes. Ask the seller whether it is still in that carton.</li>
</ul>

<h2>When to buy boxes instead</h2>
<ul>
<li><strong>The cheapest box is under the case's price per box.</strong> Check how many the shop has and whether it limits orders: one bargain box is not 12.</li>
<li><strong>You want two or three.</strong> A case only pays if you want the whole case.</li>
<li><strong>Shipping is free on boxes.</strong> A case is a heavy parcel. Compare totals at checkout, not the price on the page.</li>
</ul>

<h2>Before you pay for a case</h2>
<ol>
<li><strong>Read the title for the language.</strong> Japanese cases are sold under the same set names and codes, and they are different products.</li>
<li><strong>Check it says case, not box.</strong> A price far under the rest of the table is usually one box.</li>
<li><strong>Look at the seller.</strong> At this price, use one with a long record and a payment method that lets you dispute the order.</li>
</ol>

<h2>Next set: Blazing Fist (GD07)</h2>
<p>TCGplayer lists Blazing Fist for 29 January 2027. Its <a href="/preorders/blazing-fist">pre-order prices at every store</a> are already up. A pre-order case often starts high while few sellers list it, so compare it with 12 pre-order boxes first.</p>
<p>Every <a href="/games/gundam-card-game">Gundam Card Game box, case and starter deck</a> is on the game's page. Want to know when a case falls to your price? Set it in the <a href="/tools/deal-finder">Deal Finder</a>. For other games, see <a href="/blog/how-much-does-a-booster-box-cost">what a booster box costs in every game</a>.</p>
`,
  faq: [
    { q: "How many booster boxes are in a Gundam Card Game case?", a: "12 booster boxes of 24 packs each, as shops list the main sets' sealed cases." },
    { q: "How much is a Gundam Card Game booster box case?", a: "{{caseanswer:gun}}" },
    { q: "Is a Gundam case cheaper than buying single boxes?", a: "It depends on the set. The table on this page puts the case's price per box beside the cheapest single box in the US today." },
  ],
};
