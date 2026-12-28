// Sticky jump links under the header (owner's UX review, 2026-11-23, P1 13: "Add sticky anchors (Prices, History, Facts, FAQ)").
// Plain in-page anchors in the server HTML: no script, no layout shift (one 40px row), and the sections carry scroll-mt so the
// heading lands below the sticky header and this row.
export function JumpLinks({ links }: { links: { id: string; label: string }[] }) {
  return (
    <nav aria-label="On this page" className="jump sticky top-[var(--hdr)] z-30">
      <ul className="scroller gap-1 py-1.5 text-sm">
        {links.map((l) => (
          <li key={l.id}>
            <a href={`#${l.id}`} className="jump-link">
              {l.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
