import type { Post } from "./types";

// Trend guide batch, 7 Dec 2026: the follow-up to the December calendar. Sets due from mid-December to mid-February in games no
// sister site covers, each already listed by stores. Release dates are TCGplayer's listing dates from the catalogue; every price
// is a live {{sealed:SETID}} table (lib/post-render.ts). No contents, pack counts or MSRPs are claimed: we have no source for them.
export const newTcgReleasesJanuary2027: Post = {
  slug: "new-tcg-releases-january-2027",
  title: "New TCG releases, January and February 2027: pre-order prices",
  description: "Boxes due in January and February 2027 in Digimon, Fusion World, Union Arena, Flesh and Blood, Weiss Schwarz and hololive, with today's pre-order prices.",
  date: "2026-12-07",
  updated: "2026-12-22",
  keywords: ["new tcg releases january 2027", "upcoming tcg releases 2027", "digimon malevolent vii booster box", "fusion world story booster 02", "union arena umamusume booster box", "flesh and blood outbreak booster box", "weiss schwarz tales of series", "hololive bouncer bound booster box", "palworld eternal ascent booster box"],
  html: `
<p>Which early-2027 box is worth pre-ordering now, and where is it cheapest? This calendar covers the games most release lists skip: Digimon, Dragon Ball Super Fusion World, Union Arena, Flesh and Blood, Weiss Schwarz, the hololive card game, Palworld and Godzilla. Every set below is already listed by stores. Each has a live table with TCGplayer's market price where one exists and the cheapest in-stock or pre-order price at the stores we compare, so the numbers are today's whenever you read this.</p>
<p>Dates are the release dates TCGplayer lists for each set. A pre-order price is a store's promise to ship on release; check the store's own date before you pay.</p>

<h2>Still to come in December</h2>
<h3>Godzilla Card Game: Booster Set 5, Overlord Zero (18 December)</h3>
{{sealed:24962}}
<p>The sets from earlier in the month are in <a href="/blog/new-tcg-releases-december-2026">New TCG releases, late November to December 2026</a>.</p>

<h2>January 2027</h2>
<h3>Dragon Ball Super Fusion World: Story Booster 02 (15 January)</h3>
{{sealed:24963}}
<h3>Digimon Card Game: Malevolent VII (22 January)</h3>
{{sealed:24931}}
<h3>Union Arena: Gurren Lagann (22 January)</h3>
{{sealed:24821}}
<h3>Dragon Ball Super Fusion World: Starter Decks 13 and 14 (22 January)</h3>
{{sealed:24895}}
{{sealed:24896}}
<h3>hololive OFFICIAL CARD GAME: Bouncer Bound (29 January)</h3>
{{sealed:24869}}
<h3>Palworld Card Game: Eternal Ascent (29 January)</h3>
{{sealed:24912}}

<h2>Early February 2027</h2>
<h3>Flesh and Blood: Armory Deck Min and the Silver Age Outbreak decks (5 February)</h3>
{{sealed:24913}}
{{sealed:24915}}
<h3>Union Arena: Umamusume: Pretty Derby (12 February)</h3>
{{sealed:24926}}
<h3>Flesh and Blood: Outbreak (12 February)</h3>
{{sealed:24914}}
<p>For how Flesh and Blood boxes have priced set by set, see <a href="/blog/flesh-and-blood-booster-box-prices-by-set">Flesh and Blood booster box prices by set</a>.</p>
<h3>Weiss Schwarz: Tales of SERIES (12 February)</h3>
{{sealed:24878}}

<h2>Should you pre-order now or wait?</h2>
<ul>
<li><strong>Pre-order when stores disagree by a lot.</strong> If the cheapest store in a table is well under the others and it is a store you trust, locking that price in costs you nothing but the wait. Each set's page lists every store, cheapest first, in your currency.</li>
<li><strong>Wait when there is one store.</strong> A table with a single row is one store's opening price, not a market. More stores list a set in the weeks before release.</li>
<li><strong>Ignore a market price with no sales behind it.</strong> A TCGplayer market price on a set that is not out rests on very few sales. Where a table shows a market price far above every store, the store prices are the better guide.</li>
<li><strong>Count shipping.</strong> Every price here is the item price before shipping.</li>
<li>Not sure a store's price is fair? Paste its link into <a href="/tools/is-this-a-good-price">Is this a good price?</a></li>
</ul>
<p>Every upcoming release in every game we cover is on the <a href="/preorders">pre-orders page</a>. For what a box usually costs in each game, see <a href="/blog/how-much-does-a-booster-box-cost">How much does a booster box cost?</a> Two games start from nothing in 2027: <a href="/blog/new-trading-card-games-2027">Hellbreak and Naruto</a>.</p>
`,
  faq: [
    { q: "What TCG sets release in January 2027?", a: "By TCGplayer's listed dates: Fusion World's Story Booster 02 on 15 January, Digimon's Malevolent VII, Union Arena's Gurren Lagann and Fusion World's Starter Decks 13 and 14 on 22 January, and hololive's Bouncer Bound and Palworld's Eternal Ascent on 29 January." },
    { q: "When does Flesh and Blood Outbreak release?", a: "12 February 2027 by TCGplayer's listed date, with the Armory Deck Min and the Silver Age Outbreak decks listed for 5 February." },
    { q: "When does Union Arena Umamusume: Pretty Derby release?", a: "The booster is listed for 12 February 2027, by TCGplayer's listed date." },
    { q: "Do the prices include shipping?", a: "No. Every price is the store's item price before shipping, in the store's own currency." },
  ],
};
