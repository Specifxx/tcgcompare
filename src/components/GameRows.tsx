import Link from "@/components/Link";
import { GAME_TYPE_MIN, gameTypeHubs, gameViews } from "@/lib/game-hubs";
import { imageAt } from "@/lib/image";

/** The games the home page lists before "All N games" (owner, 2026-12-21: the 30-game list was the longest block on the page). */
export const HOME_GAMES = 8;

/**
 * Shop by game: one tile per game with one of its boxes, how many products we compare and its product types, so a visitor is one tap
 * from "Fusion World booster boxes". The biggest games lead (site.config.ts lists them by market); every other game is one tap away on
 * /games and in the header's menu. Server HTML; the photos load as they come near. On a phone the types stay on the game's own page.
 */
export function GameRows() {
  const all = gameViews();
  if (!all.length) return null;
  const views = all.slice(0, HOME_GAMES);
  return (
    <section className="shop-row" aria-labelledby="games-h">
      <div className="shop-row-head">
        <h2 id="games-h" className="shop-row-title">
          Pick your game
        </h2>
        {all.length > views.length && (
          <Link href="/games" className="shop-row-all">
            All {all.length} games <span aria-hidden="true">→</span>
          </Link>
        )}
      </div>
      <ul className="game-tiles">
        {views.map((v) => {
          const hubs = gameTypeHubs(v.line).filter((h) => h.items.length >= GAME_TYPE_MIN).slice(0, 3);
          const photo = imageAt((v.boxes.find((p) => p.image) ?? v.topSealed[0])?.image, "200w");
          return (
            <li key={v.line.id} className="game-card">
              <span className="game-card-photo">{photo && <img src={photo} alt={`${v.line.name} booster box`} width={200} height={200} loading="lazy" decoding="async" />}</span>
              <Link href={`/games/${v.line.slug}`} className="game-card-name">
                {v.line.name}
              </Link>
              <p className="game-card-count">{v.sealed.toLocaleString("en")} sealed products</p>
              {hubs.length > 0 && (
                <p className="game-card-types">
                  {hubs.map((h) => (
                    <Link key={h.slug} href={`/games/${v.line.slug}/${h.slug}`}>
                      {h.label}
                    </Link>
                  ))}
                </p>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
