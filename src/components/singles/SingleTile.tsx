import Link from "@/components/Link";
import { money, pct } from "@/lib/format";
import type { SingleTileData } from "@/lib/singles/model";

/**
 * A single card as TCG Prices draws a product (ProductTile.tsx, the same .pc-* classes): the card's picture on its plate, its
 * name, its set and number in one quiet line, and TCGplayer's market price. A plain click opens the quick view (data-qv, the
 * same panel a sealed product opens); the link stays for crawlers and new tabs.
 */
export function SingleTile({ t, eager = false }: { t: SingleTileData; eager?: boolean }) {
  return (
    <Link href={t.href} rel={t.rel} data-qv={t.qv} data-qv-name={t.name} data-qv-sub={t.sub} data-qv-img={t.img} className="group pc-link">
      <div className="plate pc-plate">
        <img src={t.img} alt={`${t.name} card`} loading={eager ? "eager" : "lazy"} decoding="async" width={400} height={558} className="pc-img" />
      </div>
      <div className="card-body pc-body">
        <p className="pc-name">{t.name}</p>
        <div className="mt-auto">
          {/* The set line in .stock-unit, which truncates: as bare text in the nowrap .pc-stock a long set name ran past the tile and
              made phone pages wider than the screen (QA guard, issue 835: /singles 421px, search 650px on a 390px phone). */}
          <p className="pc-stock" title={t.sub}>
            <span className="stock-unit">{t.sub}</span>
          </p>
          <p className="pc-row">
            <span className="pc-price">{t.cents != null ? money(t.cents) : "No sales"}</span>
            {t.change != null ? <span className={`pc-per ${t.change > 0 ? "text-emerald-600" : "text-rose-600"}`}>{pct(t.change)} 7d</span> : <span className="pc-per">market</span>}
          </p>
        </div>
      </div>
    </Link>
  );
}

export function SingleGrid({ items, eager = 0, roomy = false }: { items: SingleTileData[]; eager?: number; roomy?: boolean }) {
  return (
    <div className={roomy ? "pc-grid pc-grid-4" : "pc-grid"}>
      {items.map((t, i) => (
        <SingleTile key={t.href} t={t} eager={i < eager} />
      ))}
    </div>
  );
}
