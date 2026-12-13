import type { Post } from "./types";
import { XMAS_ORDER_ADVICE, XMAS_OTHER_MARKETS, XMAS_SEND_DATES, shortDay } from "@/lib/xmas-delivery";

// Last-minute Christmas gift guide across the games (owner, 2026-12-14: "position our sites with a good draw in strategy for
// last minute christmas gifts"). Picks are the products people opened and clicked most on TCG Prices and its sister sites in
// the week to 13 Dec 2026 (data/demand.json), each widely in stock at stores we read that day. Prices are live tokens:
// TCGplayer's market price; every product page shows the cheapest in-stock store in the visitor's market. The send-by dates
// are the carriers' own (lib/xmas-delivery.ts), never a promise that a store delivers in time.

const sendBy = XMAS_SEND_DATES.map(
  (c) =>
    `<li><b>${c.place}</b> (${c.carrier}): ${c.dates.map((d) => `${d.service} ${shortDay(d.date)}${d.note ? ` (${d.note})` : ""}`).join("; ")}.${c.footnote ? ` ${c.footnote}` : ""} <a href="${c.source}" rel="nofollow noopener">Source</a></li>`,
).join("\n");

export const lastMinuteChristmasGifts: Post = {
  slug: "last-minute-trading-card-gifts-christmas-2026",
  title: "Last-minute trading card gifts for Christmas 2026, and when to order",
  description: "The most wanted Pokémon, Magic, Lorcana, One Piece and Riftbound gifts still in stock, at every budget, with each carrier's last Christmas send dates.",
  date: "2026-12-14",
  keywords: ["last minute pokemon gifts", "last minute trading card gifts", "tcg christmas gift ideas 2026", "christmas shipping deadline pokemon cards", "trading card gift under 50", "booster box christmas gift"],
  html: `
<p>Still shopping for a card player with Christmas days away? This guide sticks to what people are actually buying this week, and only products that dozens of stores have in stock today, so there is time to compare and order. The prices here are TCGplayer's market price; each product page shows the cheapest in-stock store in your country, and switching the market at the top of the page switches the stores.</p>
<p>The quick rule: for a <b>new player</b>, a starter set or deck; for someone who <b>already plays</b>, a box from the newest set; for a <b>collector</b>, the special product everyone is talking about this year.</p>

<h2>Will it arrive by Christmas?</h2>
<p>${XMAS_ORDER_ADVICE}</p>
<ul>
${sendBy}
</ul>
<p>${XMAS_OTHER_MARKETS} Stores in your own country post fastest, and a shop near you may let you collect in person: ask before you pay.</p>

<h2>Under $20: stocking fillers</h2>
<ul>
<li>{{card:696613}} ({{price:696613}}), the pack of the year for Pokémon fans: Pokémon's 30th anniversary set.</li>
<li>{{card:717854}} ({{price:717854}}): two ready-to-play Disney Lorcana decks, the cheapest way to start playing with a friend.</li>
</ul>

<h2>$20 to $60: a starter or a gift box</h2>
<ul>
<li>{{card:704885}} ({{price:704885}}), a complete One Piece deck built around Luffy.</li>
<li>{{card:714498}} ({{price:714498}}), the newest game on the shelf, Cyberpunk.</li>
<li>{{card:719729}} ({{price:719729}}), Lorcana's Hyperia City gift box.</li>
<li>{{card:625952}} ({{price:625952}}), a Pokémon collection with promo cards and packs.</li>
<li>{{card:713238}} ({{price:713238}}), a full Yu-Gi-Oh! booster box for the price of a collection.</li>
</ul>

<h2>$100 to $175: the big present</h2>
<ul>
<li>{{card:704143}} ({{price:704143}}), one of the most wanted Pokémon products this month.</li>
<li>{{card:668632}} ({{price:668632}}), a Pokémon premium collection with its own promo cards.</li>
<li>{{card:706138}} ({{price:706138}}), Magic's Star Trek set, a favourite this week.</li>
<li>{{card:706239}} ({{price:706239}}), the newest Lorcana box.</li>
<li>{{card:714486}} ({{price:714486}}), Riftbound's holiday bundle.</li>
<li>{{card:712094}} ({{price:712094}}), a Pokémon booster box from one of the newest sets.</li>
</ul>
<p>Box prices move week to week, and the cheapest store is often under TCGplayer's market price: open a product to see today's store prices before you buy.</p>

<h2>Too late to post?</h2>
<ul>
<li><b>Buy local.</b> Filter a product's store list to your own country; many game stores also sell over the counter on the 24th.</li>
<li><b>Give a gift card.</b> TCGplayer's gift card is emailed and can be scheduled for Christmas morning, and spends on singles and sealed alike (TCGplayer ships mainly in the US).</li>
<li><b>Buy after Christmas.</b> Our <a href="/boxing-day">Boxing Day</a> page lists sealed product selling under the going price from the 26th.</li>
</ul>
<p>More help: <a href="/blog/how-much-does-a-booster-box-cost">how much a booster box costs</a> in every game, and the <a href="/tools/deal-finder">Deal Finder</a> for what is under your budget today.</p>
`,
  faq: [
    { q: "When is the last day to order trading cards for Christmas delivery?", a: "It depends on the store and the carrier. In the US, USPS's last recommended send dates are 17 December (Ground Advantage) to 19 December (Priority Mail Express); Royal Mail's are 19 to 23 December; Australia Post's Parcel Post is 21 December between the eastern states. Order at least two working days earlier so the store can pack it." },
    { q: "What is a good last-minute trading card gift?", a: "For a new player, a starter set or deck; for someone who already plays, a booster box from the newest set; and if it is too late to post, a digital gift card or a local game store." },
  ],
};
