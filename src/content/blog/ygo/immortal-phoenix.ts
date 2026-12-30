import type { Post } from "../types";

// Blog batch, 17 Dec 2026 (owner: "a couple more guides and blog posts on all of our websites"). Immortal Phoenix is the next
// Yu-Gi-Oh! TCG core booster (29 January 2027) and seven sellers already take pre-orders, so the question this month is "who is
// cheapest, and is pre-ordering worth it?". Set facts are Konami's product page (yugioh-card.com/en/products/imph); the 24-pack
// box is the retailer listing's; every price is a token read at build from the daily import.
export const post: Post = {
  slug: "immortal-phoenix-pre-order-price",
  title: "Immortal Phoenix Pre-Order: Booster Box Price and Where to Buy",
  description: "Yu-Gi-Oh! Immortal Phoenix is out 29 January 2027. What the booster box and packs cost to pre-order today, the cheapest store, and whether to wait.",
  date: "2026-12-17",
  updated: "2026-12-30",
  keywords: ["immortal phoenix pre order", "immortal phoenix booster box", "immortal phoenix booster box price", "immortal phoenix release date", "immortal phoenix yugioh", "imph booster box"],
  image: { src: "/blog/immortal-phoenix-pre-order-price.jpg", alt: "Immortal Phoenix booster box pre-order price: cheapest store against TCGplayer's market price, 17 December 2026" },
  html: `
<p>Immortal Phoenix is the next Yu-Gi-Oh! TCG core booster set, out on <strong>29 January 2027</strong> (27 January at Official Tournament Stores). Stores already take pre-orders: the 1st Edition booster box is <strong>{{price:736402}}</strong> on TCGplayer's market price today. The table below shows the cheapest store taking orders for the box and a pack right now.</p>

{{figure:736402}}

<h2>Immortal Phoenix pre-order prices today</h2>
<p>TCGplayer's market price (recent US sales) next to the cheapest in-stock or pre-order store listing we found for each product, matched by its TCGplayer id. The table is rebuilt from every day's prices; switch the market at the top of the page for stores in your own country.</p>
{{sealed:24944}}
<p>Open {{card:736402}} for every store side by side, cheapest first.</p>

<h2>What is in the set</h2>
<ul>
<li><strong>A 100-card set</strong> at a suggested US$4.49 a pack, sold in 24-pack booster boxes.</li>
<li><strong>10 Secret Rares, 14 Ultra Rares, 26 Super Rares and 50 Commons,</strong> plus Starlight Rare and extended-art versions of some cards.</li>
<li><strong>New support</strong> for the Sun God monsters built around Marik's cards, Salamangreat, Winter Raven, the "Sinful Spoils" cards and new Celestigard Xyz monsters. Every card named so far is on the <a href="/blog/immortal-phoenix-card-list">Immortal Phoenix card list</a>.</li>
</ul>
<p>Source: <a href="https://www.yugioh-card.com/en/products/imph/" rel="nofollow">Konami's Immortal Phoenix product page</a>. Konami notes set contents can change before release.</p>

<h2>What should a box cost?</h2>
<p>Use the suggested pack price as a yardstick: 24 packs at US$4.49 is US$107.76. A pre-order well under that is a store pricing to win orders early; one well over it is asking a launch premium. Early TCGplayer prices for an unreleased set rest on a handful of sales, so compare several stores rather than trusting one number.</p>

<h2>Pre-order now or wait?</h2>
<ul>
<li><strong>Pre-order</strong> if you want a box on release day, or a store is clearly under the suggested-price yardstick. Check the store's cancellation terms and when it charges your card.</li>
<li><strong>Wait</strong> if you only want specific cards. Singles of a new set usually fall over the first weeks, and a box is a lottery for any one card.</li>
<li><strong>Let us watch it.</strong> Set a <a href="/tools/deal-finder">Deal Finder</a> check on the box and it tells you when a store drops under the price you name.</li>
</ul>

<h2>Before you buy</h2>
<ol>
<li><strong>Count the shipping.</strong> Our prices are item prices before shipping.</li>
<li><strong>Check it is the English TCG 1st Edition box,</strong> not the OCG (Japanese or Asian English) product.</li>
<li><strong>Be wary of a box far under everyone else</strong> from a store you do not know. Our <a href="/blog/how-to-spot-fake-yu-gi-oh-cards">guide to spotting fake cards</a> covers what to look for.</li>
</ol>
<p>The set out now is in the <a href="/blog/glorious-victors-booster-box-price">Glorious Victors price guide</a>, and the year ahead is in our <a href="/blog/yu-gi-oh-tcg-release-schedule-late-2026">Yu-Gi-Oh! release schedule</a>.</p>
`,
  faq: [
    { q: "When does Immortal Phoenix come out?", a: "29 January 2027 in the Yu-Gi-Oh! TCG, and 27 January 2027 at Official Tournament Stores, by Konami's product page." },
    { q: "How much is an Immortal Phoenix booster box?", a: "TCGplayer's market price today is {{price:736402}}. The table on this page shows the cheapest store taking orders today." },
    { q: "How many cards are in Immortal Phoenix?", a: "100: 10 Secret Rares, 14 Ultra Rares, 26 Super Rares and 50 Commons, with Starlight Rare and extended-art versions of some cards." },
    { q: "How much is an Immortal Phoenix pack?", a: "Konami's suggested price is US$4.49 a pack; a booster box holds 24 packs." },
  ],
};
