// TCG Prices' launch draw (owner's tap, 2026-11-26: "Yes, one pack, closes 14 Dec") for the collection app, ported from MTG
// Compare's giveaway (owner, 2026-11-22). The draw, the points and the accounts live on RiftCompare (Specifxx/TCGEmpire
// lib/giveaway.ts, the "tcgprices" entry, which must say the same prize and dates); this file holds only what /giveaway shows. A sister account is a RiftCompare account, so one
// sign-in enters every site's giveaway. DECISIONS.md, 2026-11-22.
export const GIVEAWAY_SERVICE = "https://riftcompare.com";
export const GIVEAWAY_SITE = "tcgprices";

export const GIVEAWAY = {
  key: "tcgprices-app-launch-2026-12",
  title: "Win a Delta Reign booster pack",
  prizeShort: "a Delta Reign booster pack",
  prize: "One Pokémon TCG Mega Evolution: Delta Reign (ME06) booster pack",
  prizeDetail: "One sealed English booster pack, shipped to anywhere we can legally post it, at our cost.",
  imageUrl: "https://tcgplayer-cdn.tcgplayer.com/product/712099_200w.jpg",
  approxValue: "about A$9 (A$8.95 to A$9.99 at Australian stores, 22 Nov 2026)",
  opensAt: "2026-11-26T00:00:00Z",
  closesAt: "2026-12-14T12:59:59Z", // 14 Dec 2026, 23:59 AEDT
  closesText: "14 December 2026 at 11:59 pm Sydney time (AEDT)",
  drawOn: "15 December 2026",
};

export const ENTRY_POINTS = 10;
/**
 * Premium's extra, which a free account gets too by watching a price or claiming it (no purchase necessary). Owner, 2026-12-10:
 * "premium members get 200 entries", from the rounds that open 15 Dec 2026 (Sydney): 190 + the 10 for entering = 200, and every
 * free account can still reach the same 200 free. The December 2026 rounds keep their published 40 to their close.
 */
export const BONUS_POINTS = 190;
/** The bonus the December 2026 rounds opened with (a published rule is never changed mid-round). */
export const DEC_BONUS_POINTS = 40;
/** When the 190 bonus starts: the moment the December rounds close and the next ones open (15 Dec 2026, 00:00 Sydney). */
export const BONUS_190_FROM = "2026-12-14T13:00:00Z";
/** Sharing a post (RiftCompare lib/giveaway.ts, owner 2026-12-10): a social post, up to MAX_SHARES platforms, and a nofollow link from the entrant's own site. */
export const SHARE_POINTS = 20;
export const MAX_SHARES = 3;
export const LINK_POINTS = 50;
/** The bonus to show in copy today: 40 while the December rounds run, 190 after. */
export function bonusShown(now: Date = new Date()): number {
  return now.getTime() < Date.parse(BONUS_190_FROM) ? DEC_BONUS_POINTS : BONUS_POINTS;
}
/** Entering plus the bonus, as shown today: 50 in December, 200 after (what Premium starts on, and every free account can reach). */
export function startShown(now: Date = new Date()): number {
  return ENTRY_POINTS + bonusShown(now);
}
export const PREMIUM_START_POINTS = ENTRY_POINTS + BONUS_POINTS;
export const CHECKIN_POINTS = 5;
export const REFERRAL_POINTS = 25;
export const STAR_REFERRAL_POINTS = 100;
export const STAR_FRIEND_CHECKINS = 3;
export const MAX_REFERRALS = 10;
export const GIVEAWAY_EVERY_MONTHS = 2;
/** The launch's extra: opening the collection app from the home screen, once, for the first APP_POINTS_CAP entrants. */
export const APP_POINTS = 25;
export const APP_POINTS_CAP = 500;

export type GiveawayState = "upcoming" | "open" | "closed";
/** The state of the round to show now (or of `g`): the December round, then the next one, which opens as it closes. */
export function giveawayState(now: Date = new Date(), g?: { opensAt: string; closesAt: string }): GiveawayState {
  return roundState(g ?? currentGiveaway(now), now);
}
/** The leaderboard and the winner, CDN-held on RiftCompare for six hours. */
export const LEADERBOARD_URL = `${GIVEAWAY_SERVICE}/api/giveaway/leaderboard?site=${GIVEAWAY_SITE}`;

export const GIVEAWAY_SITE_NAME = "TCG Prices";
export const GIVEAWAY_GAME = "Pokémon TCG";
export const GIVEAWAY_IP_OWNER = "Nintendo, Creatures, GAME FREAK and The Pokémon Company";
export const GIVEAWAY_CONTACT = "compareempire@gmail.com";
export const GIVEAWAY_DISCORD = "https://discord.gg/s8YRcSgxRy"; // SITE.discordInvite

// ---- Rounds (owner, 2026-12-03: "the next giveaway should start as soon as possible"). The next round opens the moment this one
// closes; this site has none (owner, 2026-12-03). Its current round must say the same prize and dates as RiftCompare's GIVEAWAYS entry
// (Specifxx/TCGEmpire lib/giveaway.ts). The prize is a US$30-ish single the owner buys and posts; its value is TCGplayer's market
// price on 2 Dec 2026. Rounds after December score check-ins as streaks (RiftCompare's default).
export type GiveawayRound = typeof GIVEAWAY;
export const GIVEAWAY_ROUNDS: GiveawayRound[] = [GIVEAWAY]; // no next round here (owner, 2026-12-03: this site runs no next giveaway)

export function roundState(g: Pick<GiveawayRound, "opensAt" | "closesAt">, now: Date = new Date()): GiveawayState {
  if (now.getTime() < Date.parse(g.opensAt)) return "upcoming";
  return now.getTime() <= Date.parse(g.closesAt) ? "open" : "closed";
}

/** The round to show now: the open one, else the next to open, else the one that closed last. */
export function currentGiveaway(now: Date = new Date()): GiveawayRound {
  return (
    GIVEAWAY_ROUNDS.find((g) => roundState(g, now) === "open") ??
    GIVEAWAY_ROUNDS.find((g) => roundState(g, now) === "upcoming") ??
    [...GIVEAWAY_ROUNDS].sort((a, b) => Date.parse(b.closesAt) - Date.parse(a.closesAt))[0]
  );
}

/** The round that opens next, while another is open or just closed. */
export function nextGiveaway(now: Date = new Date()): GiveawayRound | null {
  return GIVEAWAY_ROUNDS.filter((g) => roundState(g, now) === "upcoming").sort((a, b) => Date.parse(a.opensAt) - Date.parse(b.opensAt))[0] ?? null;
}

/** "14 December 2026, 11:59 pm" in Sydney time. */
export function sydneyDateTime(iso: string | number | Date): string {
  const d = new Date(iso);
  const day = new Intl.DateTimeFormat("en-AU", { timeZone: "Australia/Sydney", day: "numeric", month: "long", year: "numeric" }).format(d);
  const time = new Intl.DateTimeFormat("en-AU", { timeZone: "Australia/Sydney", hour: "numeric", minute: "2-digit", hour12: true }).format(d).replace(/[  ]/g, " ").toLowerCase();
  return `${day}, ${time}`;
}
/** "14 December 2026" in Sydney time. */
export function sydneyDate(iso: string | number | Date): string {
  return new Intl.DateTimeFormat("en-AU", { timeZone: "Australia/Sydney", day: "numeric", month: "long", year: "numeric" }).format(new Date(iso));
}
/** "AEDT" in summer, "AEST" in winter. */
export function sydneyZone(iso: string | number | Date): string {
  return new Intl.DateTimeFormat("en-AU", { timeZone: "Australia/Sydney", timeZoneName: "short" }).formatToParts(new Date(iso)).find((p) => p.type === "timeZoneName")?.value ?? "Sydney time";
}
/** "14 Dec" for the round on now (menus, banners and slides say "closes 14 Dec"). */
export function closesShort(g: Pick<GiveawayRound, "closesAt"> = currentGiveaway()): string {
  return new Intl.DateTimeFormat("en-AU", { timeZone: "Australia/Sydney", day: "numeric", month: "short" }).format(new Date(g.closesAt));
}
/** "14 Dec, 11:59 pm Sydney" for the entry panel. */
export function closesLine(g: Pick<GiveawayRound, "closesAt"> = currentGiveaway()): string {
  return `${sydneyDateTime(g.closesAt).replace(/ (\d{4}),/, ",").replace(/^(\d+) (\w{3})\w*/, "$1 $2")} Sydney`;
}

/** Days before the claim deadline when the winner gets a reminder email (the second is the last call). */
export const CLAIM_REMINDER_DAYS = [7, 2] as const;
/**
 * The claim window is two months from the draw (owner, 2026-12-16). No redraws: a winner who has not claimed by then loses the
 * prize, and we never draw a new winner. We may still send it after that at our discretion, with no guarantee.
 */
export const CLAIM_MONTHS = 2;

/** When a claim window closes for a draw made at `drawnAt`: two calendar months later (UTC). */
export function claimDeadline(drawnAt: Date | number | string): Date {
  const d = new Date(drawnAt);
  d.setUTCMonth(d.getUTCMonth() + CLAIM_MONTHS);
  return d;
}

/** The winner timeline the rules page shows, built from the round's own dates (the winner's email carries the exact deadline). */
export function winnerTimeline(g: Pick<GiveawayRound, "closesAt" | "drawOn">): { when: string; what: string }[] {
  const drawDay = new Date(Date.parse(g.closesAt) + 86_400_000);
  return [
    { when: sydneyDateTime(g.closesAt), what: "Entries close. Points stop counting." },
    { when: `${g.drawOn}`, what: "The draw runs from drand's public random number and the winner is announced in the Winners spotlight (public name and ticket only)." },
    { when: "Within hours of the draw", what: "We email the winner a private claim link. They confirm their email, choose how their name shows, and send a postal address." },
    {
      when: `About ${sydneyDate(claimDeadline(drawDay))}`,
      what: `Claim deadline, two months after the draw. We remind the winner ${CLAIM_REMINDER_DAYS.map((d) => `${d} days`).join(" and ")} before. No claim by then and the prize expires. We do not draw another winner.`,
    },
  ];
}


/** Every closed round's winner and the rounds waiting for their draw, CDN-held on RiftCompare for six hours. */
export const WINNERS_URL = `${GIVEAWAY_SERVICE}/api/giveaway/winners?site=${GIVEAWAY_SITE}`;
/** The network winners hub (owner, 2026-12-15): every site's winners and open giveaways, held on RiftCompare. */
export const NETWORK_WINNERS_URL = `${GIVEAWAY_SERVICE}/api/giveaway/winners`;
export const NETWORK_WINNERS_PAGE = `${GIVEAWAY_SERVICE}/giveaway/winners`;
