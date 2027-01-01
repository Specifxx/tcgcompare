import type { Post } from "./types";
import { storyBars, storyFigures, storyShelf, storyTimeline } from "@/lib/story";

// New-year guide, 29 Dec 2026 (owner's ask). The question it answers: which card games are NEW in 2027, and is a new game's first box
// worth buying at launch. What only we have: the first booster box of eight games launched since 2023 against each game's newest box out,
// TCGplayer market prices from our own daily record (data/public/summary.json, 29 Dec 2026; data/history, 14 Nov 2026). Figures in the text
// are of that day and say so. Hellbreak's products and MSRPs: PHD Games (distributor). Naruto's dates: Bandai's product pages as read by
// Samurai Sword Tokyo on 25 Dec 2026, and ICv2. Magic's Star Wars set: ICv2. Not a list of sets: those are in new-tcg-releases-january-2027.
export const newTradingCardGames2027: Post = {
  slug: "new-trading-card-games-2027",
  title: "New trading card games in 2027: Hellbreak, Naruto and first-box prices",
  description: "Hellbreak arrives 22 January and Naruto in June. Their dates and prices so far, and what the first booster box of eight recent card games costs today.",
  date: "2026-12-29",
  keywords: ["new trading card games 2027", "new tcg 2027", "upcoming tcg 2027", "hellbreak tcg release date", "hellbreak booster box price", "naruto card game release date", "naruto card game 2027", "magic star wars 2027", "best new card games 2027", "should you buy the first set of a new tcg"],
  html: `
<p>Two new card games have dates for 2027: <strong>Hellbreak</strong> on 22 January, with a 24-pack booster box at a US$143 list price, and Bandai's <strong>Naruto Card Game</strong> on 25 June, with a two-deck starter set on 9 April. Magic also gets its first Star Wars set in 2027, with no date yet. In seven of the eight games we checked, the first booster box costs more today than the newest one.</p>
${storyShelf([
  { src: 485256, alt: "Disney Lorcana The First Chapter booster box", href: "/card/disney-lorcana-the-first-chapter-booster-box" },
  { src: 619072, alt: "Gundam Card Game Newtype Rising booster box", href: "/card/newtype-rising-booster-box" },
  { src: 635368, alt: "Riftbound Origins booster display", href: "/card/origins-booster-display" },
  { src: 714495, alt: "Cyberpunk Welcome to Night City retail booster box", href: "/card/welcome-to-night-city-retail-booster-box" },
  { src: 713786, alt: "Palworld Dawn of Palpagos booster box", href: "/card/dawn-of-palpagos-booster-box" },
])}
<p>Those five boxes were each the first of a new game. This page is about the games that try the same in 2027. For the next sets of the games you already play, see <a href="/blog/new-tcg-releases-january-2027">January and February's releases with pre-order prices</a>.</p>

<h2>What is new in 2027, in order</h2>
${storyTimeline([
  { when: "22 January 2027", title: "Hellbreak: Dawn of Terror", text: "Spin Master's horror game, with Dracula, Jaws and Jason Voorhees among its monsters. It was due around Halloween 2026 and moved so more could be printed." },
  { when: "5 February to 5 March 2027", title: "Naruto demo events", text: "Bandai's first chance to play in English-speaking regions, at local stores. Sign-up opens on 8 January.", soon: true },
  { when: "9 April 2027", title: "Naruto Limited Starter Set", text: "Two decks, Naruto and Sasuke, with sleeves and a promo pack. No price yet.", soon: true },
  { when: "25 June 2027", title: "Naruto Card Game, worldwide", text: "Three starter decks (Naruto, Sasuke, Gaara) and the first booster, ENTER: Naruto Uzumaki. No price yet.", soon: true },
  { when: "2027, no date", title: "Magic's first Star Wars set", text: "Not a new game, but a rival on the shelf for Star Wars: Unlimited. Wizards has given the year and nothing closer.", soon: true },
])}
<p>Sources: <a href="https://www.phdgames.com/2026/04/13/hellbreak-tcg-dawn-of-terror-jaws-vs-dracula-starter-spinmaster/" rel="nofollow">PHD Games</a>, a distributor, for Hellbreak's products; <a href="https://cardgamer.com/games/hellbreak-release-date-update/" rel="nofollow">Card Gamer</a> for its delay; <a href="https://samuraiswordtokyo.com/blogs/news/naruto-card-game-release-date-by-region" rel="nofollow">Samurai Sword Tokyo</a>, a shop that read Bandai's product pages on 25 December, for Naruto; <a href="https://icv2.com/articles/news/view/64057/can-two-star-wars-tcgs-coexist-wotc-will-release-magic-the-gathering-star-wars" rel="nofollow">ICv2</a> for Magic. Bandai's own pages differ by a day in places: one news post says 26 June.</p>

<h2>Hellbreak: what you can buy on day one</h2>
<table>
<thead><tr><th>Product</th><th>What is in it</th><th>List price</th></tr></thead>
<tbody>
<tr><td>Dawn of Terror booster box</td><td>24 packs of 13 cards</td><td>US$143</td></tr>
<tr><td>Collector Booster Bundle</td><td>9 packs, deck box, foil promo, coin, tokens</td><td>US$60</td></tr>
<tr><td>2-Player Starter: Jaws vs Dracula</td><td>Two 50-card decks and a playmat sheet</td><td>US$27</td></tr>
</tbody>
</table>
<p>By the pack, the box is the better price: US$143 for 24 is US$5.96 a pack, against US$6.67 in the bundle, which also carries the promo and a box to keep cards in. If you only want to know whether you like the game, the US$27 starter has both players' decks.</p>
<p>The maker says it moved the launch to raise its print runs. That matters for the price: a first box that is easy to find has less reason to climb. A second set, House of Malice, is already named, with its reveal set for 11 February.</p>

<h2>Naruto: three dates, no prices</h2>
<p>Bandai also makes the One Piece, Gundam, Digimon and Fusion World games, so shops know how to order from it. As of 25 December it had not said what a deck or a booster box costs, how many packs a box holds, or when pre-orders open. Any shop naming a price for the June box today is guessing, or selling a different Naruto product: there are already other Naruto cards on sale that are not this game.</p>

<h2>What did the last new games' first boxes do?</h2>
<p>We took eight games that launched in English since 2023 and compared the first booster box with the newest one on shelves. Both are TCGplayer market prices on 29 December 2026.</p>
${storyBars("First booster box of each game today, with the price of its newest box underneath.", [
  { label: "Disney Lorcana: The First Chapter (2023)", value: 407.27, show: "$407", beforeShow: "Newest box: Hyperia City, $127" },
  { label: "Fusion World: Awakened Pulse (2024)", value: 344.79, show: "$345", beforeShow: "Newest box: Reach the God, $169" },
  { label: "Gundam: Newtype Rising (2025)", value: 299.88, show: "$300", beforeShow: "Newest box: Stardust Trails, $79" },
  { label: "Riftbound: Origins (2025)", value: 158.93, show: "$159", beforeShow: "Newest box: Radiance, $90" },
  { label: "hololive: Blooming Radiance (2025)", value: 83.63, show: "$84", beforeShow: "Newest box: Diva Fever, $36" },
  { label: "Star Wars: Unlimited: Spark of Rebellion (2024)", value: 69.6, show: "$70", beforeShow: "Newest box: Homeworlds, $57" },
  { label: "Palworld: Dawn of Palpagos (2026)", value: 67.6, show: "$68", beforeShow: "Newest box: Legends Awaken, $33" },
  { label: "Godzilla: Godzilla VS. Godzilla (2025)", value: 64.06, show: "$64", beforeShow: "Newest box: Overlord Zero, $65" },
])}
<p>The first box is the dearer one in every game but Godzilla, and in five of them it costs more than twice as much as the newest. That is the case for buying early.</p>

<h2>Why that is not a reason to buy at launch</h2>
<ul>
<li><strong>First boxes fall too.</strong> Between 14 November and 29 December, Riftbound's Origins went from $226 to $159, Gundam's Newtype Rising from $380 to $300, Palworld's first box from $79 to $68 and Godzilla's from $111 to $64.</li>
<li><strong>A second printing changes everything.</strong> Palworld's first set was printed again as a 2nd Edition. That box is $26 today; the first edition of the same set is $68.</li>
<li><strong>We only see the survivors.</strong> These eight games are still on sale. Games that stopped are not in the chart, and nobody is asking for their first box.</li>
<li><strong>Few change hands.</strong> The older a first box is, the fewer sales stand behind its price. Read it as roughly right.</li>
</ul>
${storyFigures([
  { show: "7 of 8", label: "games where the first box is the dearer one" },
  { show: "$110", label: "Cyberpunk's first retail booster box, seven weeks after release" },
  { show: "$26 or $68", label: "the same Palworld set, second printing or first" },
])}

<h2>What we'd do</h2>
<ul>
<li><strong>Curious about Hellbreak?</strong> Buy the US$27 starter first. A box at or under its US$143 list price is fair; pay more only if you cannot wait for the bigger print run the maker promised.</li>
<li><strong>Waiting for Naruto?</strong> Go to a demo event in February, and hold your money until Bandai prints a price.</li>
<li><strong>Want a first box to keep?</strong> Check whether it is the first printing, and compare shops before you pay: <a href="/tools/is-this-a-good-price">Is this a good price?</a> tells you how a shop's price sits against the rest.</li>
<li><strong>Buying to play?</strong> The newest set was the cheaper box in seven of the eight games above.</li>
</ul>
<p>We have started comparing Hellbreak: its boxes and starter join <a href="/preorders">pre-orders</a> as shops and TCGplayer list them. Naruto had one early listing on 1 January, from a single seller, so there is nothing to compare it with yet. Our <a href="/price-report">price report</a> shows what a box costs in each game today.</p>
`,
  faq: [
    { q: "What new trading card games are coming out in 2027?", a: "Two have dates: Hellbreak from Spin Master on 22 January 2027, and Bandai's Naruto Card Game on 25 June 2027, with a Limited Starter Set on 9 April. Magic: The Gathering also gets its first Star Wars set in 2027, with no date announced." },
    { q: "How much is a Hellbreak booster box?", a: "The list price of a Dawn of Terror booster box is US$143 for 24 packs of 13 cards, by the distributor PHD Games. The 2-Player Starter Set, Jaws vs Dracula, is US$27." },
    { q: "When can you pre-order the Naruto Card Game?", a: "Bandai had not announced a pre-order date or a price by 25 December 2026. The starter decks and first booster are due on 25 June 2027." },
    { q: "Is the first set of a new card game worth more later?", a: "Often, not always. On 29 December 2026 the first booster box cost more than the newest one in seven of the eight games we checked, but four of those eight first boxes had lost 14% or more since mid-November." },
  ],
};
