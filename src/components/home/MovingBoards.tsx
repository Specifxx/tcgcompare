"use client";
// The boards lie on one stage that stands still while the page scrolls by; one fades into the next where it is, slowly, and a fast
// scroll plays them quicker but skips none (use-moving-stage.ts; owner, 2026-12-29 and 31). The visitor's tap, key or sideways swipe picks a board. Under reduced
// motion, or where the stage does not fit the window, they are plain tabs. Every row is a real link in the server's HTML, and a plain click
// opens the quick view where the product has one.
import Link from "@/components/Link";
import { useMarket } from "@/components/ClientPrefs";
import { planClick, track as send, usePlan } from "@/components/plans/plan-adapter";
import { type MovingBoard, type MovingRow } from "@/lib/home-moving";
import { PLAN_SITE } from "@/lib/plan-config";
import { has } from "@/lib/plans";
import { MARKET_LABEL, type Market } from "@/lib/site-types";
import { useMovingStage, useSwipe } from "./use-moving-stage";

function Row({ row, n, faded }: { row: MovingRow; n: number; faded: boolean }) {
  return (
    <li style={{ "--i": n } as React.CSSProperties} className={faded ? "mv-item is-faded" : "mv-item"} aria-hidden={faded || undefined}>
      <Link href={`/card/${row.slug}`} tabIndex={faded ? -1 : undefined} data-qv={row.slug} data-qv-name={row.title} data-qv-sub={row.sub ?? undefined} data-qv-img={row.img ?? undefined} className="group pc-link">
        <span className="plate pc-plate block">
          {row.img && <img src={row.img.replace(/_200w\.jpg$/, "_400w.jpg")} alt={row.title} width={400} height={400} loading="lazy" decoding="async" className="pc-img" />}
          <span className="pc-badge">{row.badge}</span>
        </span>
        <span className="mv-price pc-price">{row.price}</span>
        <span className="pc-name">{row.title}</span>
        {row.sub && <span className="pc-game">{row.sub}</span>}
      </Link>
    </li>
  );
}

export function MovingBoards({ byMarket }: { byMarket: Partial<Record<Market, MovingBoard[]>> }) {
  const { market: mine } = useMarket();
  const market: Market = byMarket[mine]?.length ? mine : "US";
  const { level } = usePlan();
  const boards = byMarket[market] ?? [];
  const count = boards.length;
  const { at, go, pin, stage, tabs } = useMovingStage(count, market);
  const swipe = useSwipe((by) => boards[at + by] && choose(at + by));
  if (!count) return null;
  function choose(i: number, focus = false) {
    send("home_moving", { k: `tab:${boards[i].id}` });
    go(i);
    if (focus) (tabs.current?.children[i] as HTMLElement | undefined)?.focus({ preventScroll: true });
  }
  function onKey(e: React.KeyboardEvent) {
    const to = e.key === "ArrowRight" ? (at + 1) % count : e.key === "ArrowLeft" ? (at + count - 1) % count : e.key === "Home" ? 0 : e.key === "End" ? count - 1 : -1;
    if (to < 0) return;
    e.preventDefault();
    choose(to, true);
  }
  const member = has(level, "gold");
  const locked = !member && boards.some((b) => b.free != null);

  return (
    <section className="mv shop-row" aria-labelledby="mv-h" data-home-moving="">
      <div ref={pin} className="mv-pin" style={{ "--n": count } as React.CSSProperties}>
        <div ref={stage} className="mv-stage">
          <div className="mv-head">
            <h2 id="mv-h" className="shop-row-title">
              See what&rsquo;s moving before you buy
            </h2>
            <p>Today&rsquo;s store prices, {MARKET_LABEL[market]}</p>
          </div>
          <div ref={tabs} className="mv-tabs tabs-list" role="tablist" aria-label="What's moving" onKeyDown={onKey}>
            {boards.map((b, i) => (
              <button key={b.id} type="button" role="tab" id={`mv-t-${b.id}`} aria-controls={`mv-p-${b.id}`} aria-selected={i === at} tabIndex={i === at ? 0 : -1} className="tab" onClick={() => choose(i)}>
                {b.label}
              </button>
            ))}
          </div>
          <div className="mv-boards" {...swipe}>
            {boards.map((b, i) => (
              <div
                key={b.id}
                role="tabpanel"
                id={`mv-p-${b.id}`}
                aria-labelledby={`mv-t-${b.id}`}
                className="mv-board"
                data-on={i === at || undefined}
                data-past={i < at || undefined}
              >
                <div className="mv-top">
                  <span className="mv-count" aria-hidden="true">
                    {i + 1} / {count}
                  </span>
                  <h3>{b.label}</h3>
                  <p>{b.line}</p>
                  <Link href={b.all.href} className="mv-all">
                    {b.all.text} <span aria-hidden="true">→</span>
                  </Link>
                </div>
                <ul className="mv-row">
                  {b.rows.map((r, n) => (
                    <Row key={r.slug} row={r} n={n} faded={!member && b.free != null && n >= b.free} />
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
        <div className="mv-run" aria-hidden="true" />
      </div>
      <p className="mv-foot">
        <Link href="/sealed/booster-box">Booster boxes</Link>
        <Link href="/sealed/booster-pack">Booster packs</Link>
        <Link href="/sealed">All sealed</Link>
        {locked && (
          <a
            href={PLAN_SITE.plansHref}
            onClick={() => {
              planClick("nav:home");
              send("premium_locked_click", { feature: `home-${boards[at]?.id}` });
            }}
          >
            Full lists with Premium
          </a>
        )}
      </p>
    </section>
  );
}
