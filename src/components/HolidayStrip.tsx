import Link from "@/components/Link";
import { SITE } from "@/site.config";
import { meta } from "@/lib/data";
import { saleStrip } from "@/lib/black-friday";
import { StripClose } from "./StripClose";
import { BfModeBar } from "@/components/BfModeBar";
import { TcgSalePopup } from "@/components/TcgSalePopup";
import { goHref } from "@/lib/affiliate";
import { bfModeOn, bfPhase } from "@/lib/bf-mode";
import { TCGPLAYER_STANDING } from "@/lib/offer-calendar";

// One line under the header on every page from 1 November to the day after Cyber Monday, linking the
// Black Friday page, then the Cyber Monday page (lib/black-friday.ts saleStrip; DECISIONS.md, "Black
// Friday strip", 2026-11-07). A plain link in the server HTML: never a pop-up, a countdown or "ends soon".
// For Black Friday itself (lib/bf-mode.ts, owner 2026-11-27) the line becomes the bold Black Friday bar, which falls back to it.
export function HolidayStrip() {
  const s = saleStrip((meta()?.updatedAt ?? new Date().toISOString()).slice(0, 10));
  const strip = s ? (
    <div className="relative border-b border-line bg-brand-soft" data-holiday-strip={s.event} data-promo-strip="holiday">
      <p className="truncate py-1.5 page pr-10 text-center text-xs sm:text-sm">
        <Link href={s.href} className="hover:text-fg">
          <b>{s.name} {SITE.gameShort} deals</b><span className="hidden sm:inline"> · today&apos;s store prices under TCGplayer, updated daily</span> · <span className="link">see the deals →</span>
        </Link>
      </p>
      <StripClose strip="holiday" />
    </div>
  ) : null;
  const now = Date.now();
  const on = bfModeOn(now);
  // After the sale the bar and the card keep running with the offer calendar (lib/offer-calendar.ts, owner 2026-11-28).
  return (
    <>
    <BfModeBar
      on={on} phase={bfPhase(now)} now={now}
      href="/black-friday"
      evergreen={{
        tcgplayer: true,
        title: "Sealed deals for every card game",
        line: "store prices under TCGplayer today",
        href: "/drops",
        hrefs: { boxingDay: "/boxing-day", afterChristmas: "/boxing-day", newYear: "/january-sales" },
        ad: (
        <a
          href={goHref({ url: "https://www.tcgplayer.com/", source: "tcgplayer", market: "US" }, undefined, "offer_bar")}
          rel="sponsored nofollow noopener"
          className="underline underline-offset-2"
        >
          <span style={{ color: "#fff" }}>{TCGPLAYER_STANDING.short}</span>
        </a>
        ),
      }}
      title={"Sealed deals for every card game"}
      line="store prices under TCGplayer today"
      ad={
        <a
          href={goHref({ url: "https://www.tcgplayer.com/", source: "tcgplayer", market: "US" }, undefined, "bf_mode")}
          rel="sponsored nofollow noopener"
          className="underline underline-offset-2"
        >
          <span style={{ color: "#fff" }}>TCGplayer sale: 10% store credit on everything</span>
        </a>
      }
    >
      {strip}
    </BfModeBar>
    {/* TCGplayer's sale card (owner, 2026-11-27): once a visit, never while typing, closes for good (TcgSalePopup.tsx). */}
    <TcgSalePopup slotKey="ce_prompt_slot" dealsHref="/black-friday" offerHref={"/drops"} gifts={<>
        <a href={goHref({ url: `https://www.tcgplayer.com/search/pokemon/product?productLineName=pokemon&q=elite+trainer+box&ProductTypeName=Sealed+Products`, source: "tcgplayer", market: "US" }, undefined, "gift_popup")} rel="sponsored nofollow noopener"><b>Under the tree</b><span>Pokémon Elite Trainer Boxes</span></a>
        <a href={goHref({ url: `https://www.tcgplayer.com/search/magic/product?productLineName=magic&q=commander+deck&ProductTypeName=Sealed+Products`, source: "tcgplayer", market: "US" }, undefined, "gift_popup")} rel="sponsored nofollow noopener"><b>For a new player</b><span>Magic Commander decks</span></a>
        <a href={goHref({ url: `https://www.tcgplayer.com/search/one-piece-card-game/product?productLineName=one-piece-card-game&q=booster+box&ProductTypeName=Sealed+Products`, source: "tcgplayer", market: "US" }, undefined, "gift_popup")} rel="sponsored nofollow noopener"><b>The big gift</b><span>One Piece booster boxes</span></a>
        <a href={goHref({ url: `https://www.tcgplayer.com/search/pokemon/product?productLineName=pokemon&q=booster+bundle&ProductTypeName=Sealed+Products`, source: "tcgplayer", market: "US" }, undefined, "gift_popup")} rel="sponsored nofollow noopener"><b>Stocking stuffers</b><span>Pokémon booster bundles</span></a>
      </>}>
      <a href={goHref({ url: `https://www.tcgplayer.com/search/pokemon/product?productLineName=pokemon&ProductTypeName=Sealed+Products`, source: "tcgplayer", market: "US" }, undefined, "bf_popup")} rel="sponsored nofollow noopener">Pokémon sealed</a>
      <a href={goHref({ url: `https://www.tcgplayer.com/search/magic/product?productLineName=magic&ProductTypeName=Sealed+Products`, source: "tcgplayer", market: "US" }, undefined, "bf_popup")} rel="sponsored nofollow noopener">Magic sealed</a>
      <a href={goHref({ url: `https://www.tcgplayer.com/search/one-piece-card-game/product?productLineName=one-piece-card-game&ProductTypeName=Sealed+Products`, source: "tcgplayer", market: "US" }, undefined, "bf_popup")} rel="sponsored nofollow noopener">One Piece sealed</a>
    </TcgSalePopup>
    </>
  );
}

