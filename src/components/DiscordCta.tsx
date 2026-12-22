
/** The family's Telegram channel: the same checked drops as the Discord hub (2026-11-21). */
export const TELEGRAM_URL = "https://t.me/tcgdealsrestocks";
// "Join the Discord" with a reason to join (owner, 2026-11-20: "5 months and 9 members"). The family's ONE hub server,
// "TCG Deals & Restocks", posts sealed restocks and price drops twice a day; each site links its own never-expiring
// invite code so the server's Invites list counts the members each site brings. Server-rendered, no state, no pop-up,
// never above a price (under the price table and in the footer). DECISIONS.md, 2026-11-20.
// The hub's own game rooms (2026-12-01, a test read on 8 Dec): the box on a product page names the game and the room
// its drops land in, so the reason to join is this game, not "deals" in general. A game without its own room keeps
// the general wording and points at #more-tcgs. The footer has no game and keeps the general wording.
const HUB_ROOMS: Record<string, string> = {
  mtg: "magic",
  pkm: "pokemon",
  pkj: "pokemon",
  op: "one-piece",
  ygo: "yugioh",
  rb: "riftbound",
  lor: "lorcana",
};

export function hubRoomOf(lineId: string | null | undefined): { room: string; own: boolean } {
  const room = lineId ? HUB_ROOMS[lineId] : undefined;
  return room ? { room, own: true } : { room: "more-tcgs", own: false };
}

export function DiscordCta({
  href,
  className = "",
  game,
  also,
}: {
  href: string | undefined | null;
  className?: string;
  /** The product's game ({id, short}); omitted in the footer. */
  game?: { id: string; short: string } | null;
  /** Deal Planet's invite (footer only, 2026-12-03): one plain text line under the hub's wording, no second button. */
  also?: string | null;
}) {
  if (!href) return null;
  const hub = game ? hubRoomOf(game.id) : null;
  return (
    <aside
      aria-label="Our Discord"
      className={`flex flex-col gap-3 rounded-xl border border-[#5865F2]/40 bg-[#5865F2]/10 p-4 text-left sm:flex-row sm:items-center sm:justify-between ${className}`}
    >
      <div>
        {hub && game && hub.own ? (
          <>
            <p className="text-sm font-bold">{game.short} restocks and price drops, free in #{hub.room} on Discord</p>
            <p className="mt-0.5 text-xs opacity-80">
              Sealed {game.short} restocks and price drops from the stores we track, posted in #{hub.room} and checked at
              the store first. Also on Telegram.
            </p>
          </>
        ) : (
          <>
            <p className="text-sm font-bold">Restock and price-drop alerts, free on Discord and Telegram</p>
            <p className="mt-0.5 text-xs opacity-80">
              Sealed restocks and price drops from the stores we track, posted twice a day and checked at the store
              first.{hub ? ` Smaller games share the #${hub.room} room.` : ""}
            </p>
            {also && (
              <p className="mt-1 text-xs opacity-80">
                Deals beyond cards (LEGO, figures, tech, beauty) in seven countries, voted up by shoppers:{" "}
                <a href={also} target="_blank" rel="noopener noreferrer" className="font-semibold underline">
                  join Deal Planet
                </a>
                .
              </p>
            )}
          </>
        )}
      </div>
      <div className="flex shrink-0 flex-wrap gap-2">
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-10 shrink-0 items-center justify-center rounded-lg bg-[#4752C4] px-4 py-2 text-sm font-semibold text-[#ffffff] hover:bg-[#3C45A5]"
        >
          Join the Discord
        </a>
        <a
          href={TELEGRAM_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex shrink-0 items-center justify-center rounded-lg bg-[#1A73A0] px-4 py-2 text-sm font-semibold text-[#ffffff] hover:bg-[#155F85]"
        >
          Telegram
        </a>
      </div>
    </aside>
  );
}
