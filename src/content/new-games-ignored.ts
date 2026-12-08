// TCGplayer categories the weekly New games read (lib/new-games.ts) should stop reporting: a line that is not a
// card game, or a game looked at and left out. One entry per category id, with the reason and the date. A game we
// list goes in SITE.lines instead, and needs no entry here.
export const NEW_GAMES_IGNORED: { categoryId: number; why: string }[] = [];
