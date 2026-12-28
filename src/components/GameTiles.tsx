import Link from "@/components/Link";
import { gameViews } from "@/lib/game-hubs";
import { imageAt } from "@/lib/image";

/** Every game on /games: the home page's game card (GameRows.tsx), with the game's own line of words. Plain links, server HTML. */
export function GameTiles() {
  const views = gameViews();
  if (!views.length) return null;
  return (
    <section aria-labelledby="games-h">
      <h2 id="games-h" className="sr-only">Pick your game</h2>
      <ul className="game-tiles">
        {views.map((v) => {
          const photo = v.boxes.find((p) => p.image) ?? v.topSealed[0];
          const src = imageAt(photo?.image, "200w");
          return (
            <li key={v.line.id} className="game-card">
              <span className="game-card-photo">{src && <img src={src} alt={photo!.name} loading="lazy" decoding="async" width={200} height={200} />}</span>
              <Link href={`/games/${v.line.slug}`} className="game-card-name">{v.line.name}</Link>
              <p className="game-card-count">{v.sealed.toLocaleString("en")} sealed products · {v.sets.length} sets</p>
              <p className="game-card-blurb">{v.line.blurb}</p>
              {v.newest && <p className="game-card-count mt-auto pt-3">Newest: {v.newest.name}</p>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
