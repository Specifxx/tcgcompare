/** The sets a search names, as links above its results (lib/search-sets.ts). */
export function SetChips({ sets }: { sets: readonly { href?: string; name: string; set: string }[] }) {
  return (
    <ul className="mb-4 flex flex-wrap gap-2">
      {sets.map((s) => (
        <li key={s.href}>
          <a className="chip" href={s.href}><b className="text-ink">{s.name}</b>&nbsp;{s.set.replace(/^Set · /, "")}</a>
        </li>
      ))}
    </ul>
  );
}
