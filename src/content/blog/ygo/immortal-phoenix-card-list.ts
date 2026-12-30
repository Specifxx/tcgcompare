import type { Post } from "../types";

// Immortal Phoenix's TCG cards while they are being shown (2026-12-30, owner: a card gallery of every reveal for each game launching from
// 29 January, in Google). Names from Konami's announcement as YGOrganization carried it (21 Sep 2026). The gallery (lib/launches.ts)
// draws itself in once TCGplayer lists cards with pictures.
export const post: Post = {
  slug: "immortal-phoenix-card-list",
  gallery: "immortal-phoenix",
  title: "Immortal Phoenix Card List: Every Yu-Gi-Oh! TCG Card Revealed",
  description: "Every Yu-Gi-Oh! Immortal Phoenix card Konami has named for the TCG, by theme: Sun God, Salamangreat, Winter Raven and Celestigard, before release on 29 January 2027.",
  date: "2026-12-30",
  keywords: ["immortal phoenix card list", "immortal phoenix spoilers", "yugioh immortal phoenix cards", "imph card list", "immortal phoenix card gallery", "immortal phoenix leaks"],
  html: `
<p>Konami has named <strong>22 cards</strong> of the 100-card <strong>Immortal Phoenix</strong> set for the Yu-Gi-Oh! TCG so far. It is out on <strong>29 January 2027</strong>, and on 27 January at Official Tournament Stores. The named cards are below, by theme. For the box, see <a href="/blog/immortal-phoenix-pre-order-price">Immortal Phoenix pre-order prices</a>.</p>
<!--launch-gallery-->
<h2>Sun God: Marik's cards, rebuilt</h2>
<ul>
<li>The Winged Dragon of Ra, Sun God of Darkness (Fusion Monster)</li>
<li>Lava Golem, Steelcage of the Sun God (Fusion Monster)</li>
<li>Helpoemer, Chanter of the Sun God</li>
<li>Makyura, Destructor of the Sun God</li>
<li>Gil Garth, Exterminator of the Sun God</li>
<li>Viser Des Shock, Tormentor of the Sun God</li>
<li>The Immortal Sun God (Quick-Play Spell)</li>
</ul>
<p>The new Winged Dragon of Ra is the first DIVINE, Divine-Beast monster that lives in the Extra Deck, which makes it the card most collectors will look for first.</p>

<h2>Winter Raven and Sinful Spoils</h2>
<ul>
<li>Diabellze, Heiress of the Winter Raven's Forest</li>
<li>Mart, Knight of the Winter Raven</li>
<li>Anu, Knight of the Winter Raven</li>
<li>Zaltys, Knight of the Winter Raven (Level 5 Synchro)</li>
<li>Aitvaras, Knight of the Winter Raven (Level 5 Synchro)</li>
<li>Deep Forest of the Winter Raven (Field Spell)</li>
<li>Purifire of the Winter Raven's Forest</li>
<li>Sinful Spoils of the Winter Raven's Forest</li>
</ul>

<h2>Salamangreat</h2>
<ul>
<li>King of Beasts, Risen from the Valley of Flames (Link-3, a new take on Salamangreat Heatleo)</li>
<li>Salamangreat Markhor</li>
<li>Salamangreat Bastella</li>
<li>Salamangreat Shrine</li>
</ul>

<h2>Celestigard and the rest</h2>
<ul>
<li>Celestigard Star-Eclipsing Aetos Dios (Rank 5 Xyz)</li>
<li>Fusion of Above and Below (Spell)</li>
<li>Chomplush</li>
</ul>

<h2>Rarities: how the 100 cards split</h2>
<p>The set has 10 Secret Rares, 14 Ultra Rares, 26 Super Rares and 50 Commons. Five cards also come with extended art, and 20 more have a Starlight Rare version. Konami has not said which named card has which rarity, so be careful with any list that does.</p>

<h2>Is the Japanese list the same?</h2>
<p>Not exactly. The TCG set is built from the earlier Japanese set plus world premiere cards that come out in the TCG first. A card on a Japanese list is a good sign, but only Konami's TCG list is final.</p>
<p>Found a box or a single at a price you are not sure about? The <a href="/tools/is-this-a-good-price">is this a good price? tool</a> checks it against every store we read.</p>

<h2>Where this list comes from</h2>
<p>The names are from Konami's announcement as carried by <a href="https://ygorganization.com/immortalphoenixtcg" rel="nofollow">YGOrganization</a> on 21 September 2026, read again on 30 December. Konami notes that names and contents can change. Card pictures join this page as soon as TCGplayer lists them.</p>
`,
  faq: [
    { q: "How many cards are in Immortal Phoenix?", a: "100: 10 Secret Rares, 14 Ultra Rares, 26 Super Rares and 50 Commons." },
    { q: "Is there a new Winged Dragon of Ra in Immortal Phoenix?", a: "Yes. The Winged Dragon of Ra, Sun God of Darkness is a Fusion Monster in the set." },
    { q: "When does Immortal Phoenix release in the TCG?", a: "29 January 2027, and 27 January 2027 at Official Tournament Stores." },
  ],
};
