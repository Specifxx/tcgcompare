import type { Post } from "./types";

// Boxing Day and after-Christmas guide (owner, 2026-12-25: "We need some boxing day guides to capture SEO for our websites that
// should be indexed ASAP"). One address for both names of the sale: Australia, the UK, Canada and New Zealand shop Boxing Day, the
// US shops after Christmas. The question it answers, "is it cheaper than Black Friday?", comes from our own daily record of store
// prices (lib/black-friday-check.ts, live tokens). The shops' sale terms were read on their own pages on 25 December 2026.

export const boxingDayDeals: Post = {
  slug: "boxing-day-tcg-deals-2026",
  title: "Boxing Day and after-Christmas TCG deals: cheaper than Black Friday?",
  description: "Pokémon, Magic, One Piece and more: which sealed boxes cost less now than on Black Friday, by game and country, and which card shops have a real sale.",
  date: "2026-12-25",
  keywords: ["boxing day pokemon cards", "boxing day tcg deals", "boxing day trading card sale", "boxing day booster box deals", "after christmas pokemon deals", "after christmas tcg sales", "boxing week pokemon cards canada"],
  html: `
<p><b>Most sealed boxes and packs cost no more now than they did over Black Friday, but only about one in four or five costs less.</b> In the US, {{bf:US}} of {{bf:US:n}} products are at or under their Black Friday price and {{bf:US:lower}} are under it. In Australia it is {{bf:AU}} and {{bf:AU:lower}}, in the UK {{bf:UK}} and {{bf:UK:lower}}, in Canada {{bf:CA}} and {{bf:CA:lower}}. So buy the box you wanted if its price below is good, and don't buy one because a banner says sale.</p>
<p>Today's cheapest boxes against the other stores are on the <a href="/boxing-day">Boxing Day deals page</a>, for each country and rebuilt every day.</p>

<h2>Is your game cheaper than on Black Friday?</h2>
<p>The share of each game's sealed products whose cheapest in-stock store asks the same or less now than its lowest price from 27 to 30 November 2026.</p>
{{study:blackfriday}}
<p>A high figure means that missing Black Friday cost you little. A low one means more of the game costs more than it did, so compare harder before you buy.</p>

<h2>The newest booster box in each game</h2>
<p>US stores, before shipping. Open a box to see every store's price in your own country.</p>
{{study:blackfridayboxes}}

<h2>Which shops have a Boxing Day sale on cards?</h2>
<p>What the shops' own pages said on 25 December 2026. Many sales leave trading cards out, so read the terms.</p>
<ul>
<li><b>Australia:</b> <a href="https://www.ebgames.com.au/boxing-day-sale" rel="nofollow noopener">EB Games</a> has 40% off its Magic Marvel Super Heroes range and 50% off Yu-Gi-Oh!. Good Games runs an in-store sale from 26 December to 10 January, but its terms leave trading card games out.</li>
<li><b>Canada:</b> <a href="https://facetofacegames.com/pages/boxing-week-sale-2026" rel="nofollow noopener">Face to Face Games</a> has a Boxing Week sale until noon Eastern on 2 January, with up to 50% off selected Magic, Pokémon, Lorcana and sealed product, and free shipping in Canada over C$200.</li>
<li><b>UK:</b> <a href="https://elemental.cards/collections/boxing-day-sales" rel="nofollow noopener">Elemental Cards</a> has up to 50% off, including Lorcana's Azurite Sea box at £100. Most of its Pokémon boxes in the sale are Asian-language ones, so check the language first.</li>
<li><b>US:</b> shops don't call it Boxing Day, and we found no after-Christmas sale across a whole card shop. Compare the price of the box you want instead, and see <a href="/blog/is-tcgplayer-cheapest-for-sealed-product">how often a US store beats TCGplayer</a>.</li>
</ul>

<h2>Buy now or wait?</h2>
<ul>
<li><b>Buy</b> when the cheapest store is at or under its Black Friday price and more than one store is close to it. The <a href="/tools/is-this-a-good-price">good price checker</a> tells you whether a price is good.</li>
<li><b>Skip it</b> when only one store is far under the rest. Check first that it is the same product, in English, and ready to ship.</li>
<li><b>Add delivery</b> before you compare. A box that is $5 cheaper with $12 shipping is not cheaper.</li>
<li><b>Set an alert</b> if the price is not there yet: every product page can email you when a store goes under the price you name.</li>
</ul>

<h2>How we compare</h2>
<p>We read store prices every day and keep each product's lowest in-stock price, in each country's own currency and before shipping. This page compares the latest price with the lowest one from Friday 27 to Monday 30 November. Products that were out of stock on either side are left out, and so are gaps of 40% or more, which are usually a changed listing. eBay and Amazon prices are never counted.</p>
`,
  faq: [
    { q: "Are trading cards cheaper on Boxing Day than on Black Friday?", a: "Mostly the same. In the UK, {{bf:UK}} of the sealed products we compared cost no more now than over Black Friday weekend, and {{bf:UK:lower}} cost less. In Australia it is {{bf:AU}} and {{bf:AU:lower}}, and in Canada {{bf:CA}} and {{bf:CA:lower}}." },
    { q: "Do US card shops have after-Christmas sales?", a: "Not as one big event. Of {{bf:US:n}} sealed products at US stores, {{bf:US:lower}} cost less now than over Black Friday weekend and {{bf:US:higher}} cost more, so check the product you want instead of waiting for a sale." },
    { q: "When do the Boxing Day card sales end?", a: "It depends on the shop. Face to Face Games in Canada says its Boxing Week sale ends at noon Eastern on 2 January 2027. Check the date on the shop's own sale page." },
  ],
};
