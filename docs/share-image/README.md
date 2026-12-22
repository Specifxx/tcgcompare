# The home page's link picture

`src/app/opengraph-image.jpg` and `src/app/twitter-image.jpg` (the same file, 2400×1260) are what Reddit, Discord, X and WhatsApp
show with a link to this site. It is one fixed file (owner, 2026-10-14) with real products on it (owner, 2026-12-18). This folder draws
it for TCG Prices, for the six sites on the same engine: Gundam Compare (also its Gunpla pages, `public/og/gunpla.jpg`),
Lorcana Compare, YGO Compare, Cyberpunk Compare, FabCompare and SWUCompare, and for two others: FigureCompare
(`src/app/opengraph-image.jpg` only) and BrickCompare (`public/og.jpg`).

Draw it again when its boxes are no longer the newest ones:

1. Put the products in `sites.json`. `ref` is a TCGplayer product id, or a name for a shop's own photo with its address in `photo`.
   `white` turns a pale grey studio ground white. `strip` sets full-width photos side by side, for photos on dark grounds.
2. `node fetch.mjs` saves the photos in `photos/`. TCGplayer's photo server cannot be reached from the cloud container: run this step in
   a one-off GitHub Actions job on a `claude/` branch that commits `photos/` to that branch, and never merge the job.
3. `REPOS=<the folder with the repos side by side> node draw.mjs [site id …]` writes `out/<site id>.jpg`. It needs `playwright` and
   `sharp`, and reads each site's own icon and fonts from its repo.
4. Look at every picture, at full size and at 360 px wide, then copy it over both files in that site's repo.

Rules: products' own photos only, never a text cover, a generic illustration or AI art. No price, and no count that goes out of date: the
store counts are rounded well down. Nothing essential below y 575, where Reddit and X draw the address. Under 600 KB, because WhatsApp
shows no picture that is bigger (`tests/home-picture.test.ts`).
