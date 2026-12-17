import type { Post } from "../types";

// Trend guide batch, 7 Dec 2026: Glorious Victors released on 4 December, so its box and pack pages are what people search this
// week, and the next two sets are already on pre-order. The tables are live ({{sealed:SETID}}, {{price:ID}}); the set facts are
// Konami's as reported by ICv2 (the same source as src/content/preorders.ts); later dates are TCGplayer's listed dates.
export const post: Post = {
  slug: "glorious-victors-booster-box-price",
  title: "Glorious Victors booster box price: buy now or wait?",
  description: "Glorious Victors is out: what the booster box and a pack cost today at the cheapest store and on TCGplayer, what is in the set, and what is next.",
  date: "2026-12-07",
  updated: "2026-12-17",
  keywords: ["glorious victors booster box", "glorious victors booster box price", "glorious victors price", "glorious victors yugioh", "immortal phoenix pre order", "maze of machines pre order"],
  html: `
<p>Glorious Victors came out on 4 December 2026 and is the newest Yu-Gi-Oh! TCG booster set. On TCGplayer's market price today the 1st Edition booster box is <b>{{price:713238}}</b> and a pack is <b>{{price:713237}}</b>. This page shows the cheapest store for each, what the set holds, and whether to buy this week or wait.</p>

<h2>What Glorious Victors costs today</h2>
<p>TCGplayer's market price (recent US sales) and the cheapest in-stock store listing we found for each product. The table is rebuilt from every day's prices. Switch the market at the top of the page for stores in your own country and currency.</p>
{{sealed:24822}}
<p>Open {{card:713238}} for every store and TCGplayer side by side, cheapest in stock first.</p>

<h2>What is in the set</h2>
<ul>
<li><b>A 60-card booster set</b> with 7-card packs at a suggested US$4.49 a pack.</li>
<li><b>3 Secret Rares, 10 Ultra Rares, 10 Super Rares and 37 Rares,</b> plus 15 Collector's Rares and 10 Starlight Rares.</li>
<li><b>New strategies:</b> Zenet (Normal Monsters in the Graveyard supporting Ritual Monsters) and Trirealm Rift monsters.</li>
</ul>
<p>Source: Konami's announcement as reported by <a href="https://icv2.com/articles/news/view/63153/new-yu-gi-oh-tcg-booster-set-revealed" rel="nofollow">ICv2</a>.</p>

<h2>Buy now or wait?</h2>
<ul>
<li><b>Compare the pack price with the suggested US$4.49.</b> In the US, a store pack at or under that is ordinary retail. A box priced well above its packs added up at US$4.49 is a launch-week premium.</li>
<li><b>Launch-week market prices are thin.</b> TCGplayer's market price in a set's first days rests on few sales, so trust the spread of store prices over a single number.</li>
<li><b>Waiting costs nothing if you only want to open packs.</b> Set a <a href="/tools/deal-finder">Deal Finder</a> check on the box and it will tell you when a store drops under the price you name.</li>
<li><b>If you want specific cards to play with,</b> singles are usually the cheaper route than a box.</li>
</ul>

<h2>What comes next</h2>
<p><b>Immortal Phoenix</b> is listed for 29 January 2027 and stores already take pre-orders:</p>
{{sealed:24944}}
<p>The full pre-order guide: <a href="/blog/immortal-phoenix-pre-order-price">Immortal Phoenix booster box price and where to buy</a>.</p>
<p><b>Maze of Machines</b> is listed for 19 March 2027:</p>
{{sealed:24965}}
<p>Those dates are TCGplayer's listed release dates. The full calendar is in our <a href="/blog/yu-gi-oh-tcg-release-schedule-late-2026">Yu-Gi-Oh! release schedule</a>, and the set before this one is in the <a href="/blog/magnificent-maestros-price">Magnificent Maestros price guide</a>.</p>

<h2>Before you buy</h2>
<ol>
<li><b>Count the shipping.</b> Our prices are item prices before shipping.</li>
<li><b>Check it is the English TCG product</b> and 1st Edition if that matters to you.</li>
<li><b>Be wary of a box far under everyone else.</b> Buy sealed product from a store you trust. Our <a href="/blog/how-to-spot-fake-yu-gi-oh-cards">guide to spotting fake cards</a> covers what to look for.</li>
</ol>
`,
  faq: [
    { q: "When did Glorious Victors come out?", a: "4 December 2026, in the Yu-Gi-Oh! TCG." },
    { q: "How much is a Glorious Victors booster box?", a: "TCGplayer's market price today is {{price:713238}}. The table on this page shows the cheapest in-stock store price today, in your own currency." },
    { q: "How much is a Glorious Victors pack?", a: "The suggested price is US$4.49 for a 7-card pack; TCGplayer's market price today is {{price:713237}}." },
    { q: "What is the next Yu-Gi-Oh! set after Glorious Victors?", a: "Immortal Phoenix, listed for 29 January 2027, then Maze of Machines, listed for 19 March 2027, by TCGplayer's listed dates." },
  ],
};
