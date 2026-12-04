import type { Post } from "./types";

// Keyword run, 5 Dec 2026: ME07 Flowing Fists was announced 19 Nov (ICv2) for 6 Feb 2027, and US stores already list its
// booster box, Elite Trainer Box and bundle as pre-orders. A pre-order price guide from the day's data, in the shape of
// the Delta Reign guide. Prices are tokens; the only fixed facts are ICv2's release date and product list.
export const pokemonFlowingFistsPreorderPrices: Post = {
  slug: "pokemon-flowing-fists-preorder-prices",
  title: "Pokémon Flowing Fists Pre-order Prices: Booster Box, ETB, Bundle",
  description: "What Pokémon Mega Evolution Flowing Fists (out 6 February 2027) costs to pre-order today: booster box, Elite Trainer Box and bundle, with the cheapest store.",
  date: "2026-12-05",
  keywords: ["flowing fists booster box", "flowing fists preorder", "pokemon flowing fists price", "flowing fists elite trainer box", "flowing fists booster bundle", "me07 flowing fists", "flowing fists release date"],
  html: `
<p>Pokémon TCG: Mega Evolution, Flowing Fists (ME07) reaches stores on <strong>6 February 2027</strong>, according to The Pokémon Company's announcement reported by ICv2 on 19 November 2026. Stores already take pre-orders: the booster box is {{price:735045}} on TCGplayer's market price, the Elite Trainer Box is {{price:735050}} and the booster bundle {{price:735066}}. This guide lists every Flowing Fists product with today's price and the cheapest store we read, refreshed with every daily import.</p>

{{figure:735045}}

<h2>Every Flowing Fists product</h2>
<p>The table is read from the same daily import as every product page: TCGplayer's market price (the average of recent completed sales, in US dollars) and the cheapest in-stock store listing we can match to that exact product. Before release, "in stock" means the store takes the order now and ships on or after release.</p>
{{sealed:24955}}
<p>ICv2 lists the release's formats as Elite Trainer Boxes, Build &amp; Battle boxes, 3-booster blisters, booster displays and hanger packs. A format with no row above has no price we can show yet; it joins the table when it appears.</p>

<h2>Should you pre-order?</h2>
<ul>
<li><strong>Pre-order prices are not release prices.</strong> On a new set, prices often move in the first weeks after release as supply arrives. Compare the store rows: some stores price a pre-order at the usual retail level, others well above it.</li>
<li><strong>Booster box ({{price:735045}}) or Elite Trainer Box ({{price:735050}})?</strong> The box is the cheaper way to buy many packs; the Elite Trainer Box adds sleeves, dice and a storage box. If you want only packs, the box and the bundle ({{price:735066}}) are the direct routes.</li>
<li><strong>The Pokémon Center Elite Trainer Box</strong> ({{price:735049}}) is an exclusive; you pay for where it comes from, so expect a premium over the standard box.</li>
<li>Set a <a href="/tools/deal-finder">Deal Finder</a> check on the box if you would rather wait for release-week prices.</li>
</ul>

<h2>Compared with the last two sets</h2>
<p>For how a new Pokémon set's prices settle after release, see <a href="/blog/pokemon-delta-reign-sealed-prices">Pokémon Delta Reign sealed prices</a>. Ascended Heroes' booster bundle is {{price:668541}} and its Elite Trainer Box {{price:668496}} today. For what boxes cost across games, see <a href="/blog/how-much-does-a-booster-box-cost">How much does a booster box cost?</a></p>
<p>Every <a href="/games/pokemon">Pokémon sealed product</a> is on its game hub, and the <a href="/sets/me07-flowing-fists">Flowing Fists set page</a> lists the whole release.</p>
`,
  faq: [
    { q: "When does Pokémon Flowing Fists come out?", a: "ICv2 reported a US release on 6 February 2027." },
    { q: "How much is a Flowing Fists booster box?", a: "TCGplayer's market price today is {{price:735045}}. The table above shows the cheapest store taking pre-orders." },
    { q: "How much is the Flowing Fists Elite Trainer Box?", a: "{{price:735050}} for the standard box on TCGplayer's market price; the Pokémon Center exclusive is {{price:735049}}." },
  ],
};
