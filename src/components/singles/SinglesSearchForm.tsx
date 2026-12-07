/** The singles search box: a plain GET form to /singles/search (no script needed), in the site's own input style. */
export function SinglesSearchForm({ q = "", game, big = false }: { q?: string; game?: string | null; big?: boolean }) {
  return (
    <form action="/singles/search" method="get" role="search" className="flex w-full max-w-2xl gap-2">
      {game && <input type="hidden" name="game" value={game} />}
      <label htmlFor="singles-q" className="sr-only">
        Search single cards
      </label>
      <input
        id="singles-q"
        name="q"
        type="search"
        defaultValue={q}
        placeholder="Card name, set code or number (e.g. Charizard ex 199)"
        autoComplete="off"
        enterKeyHint="search"
        className={`min-w-0 flex-1 rounded-xl border border-line bg-surface px-4 text-ink placeholder:text-muted focus:border-brand focus:outline-none ${big ? "min-h-14 text-base" : "min-h-12 text-sm"}`}
      />
      <button type="submit" className={`btn-primary shrink-0 px-5 ${big ? "min-h-14" : "min-h-12"}`}>
        Search
      </button>
    </form>
  );
}
