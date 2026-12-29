// The boxes TCG Prices compares in Japanese, Korean and Chinese (DECISIONS.md, 2026-12-29). A short list on purpose: under fifty addresses a
// language, each one a box people there buy and a shop there sells. Keyed by the English product's slug, so a box has one address in every
// language. Names are the publisher's own; a Chinese or Korean name we could not confirm is left out and the page shows the Japanese one.

export type AsiaLang = "ja" | "zh" | "ko";
export const ASIA_LANGS: AsiaLang[] = ["ja", "zh", "ko"];
export type AsiaLine = "pkj" | "op" | "fw" | "gun";

export interface AsiaBox {
  slug: string;
  line: AsiaLine;
  /** The set code printed on the pack. */
  code: string;
  /** Japanese release day; null where we have not confirmed one. */
  out: string | null;
  ja: string;
  ko?: string;
  zh?: string;
  /** Other ways shops write the name. */
  also?: string[];
}

const p = (code: string, out: string, slug: string, ja: string, ko: string, zh?: string, also?: string[]): AsiaBox => ({ slug: `${slug}-booster-box`, line: "pkj", code, out, ja, ko, zh, also });
const n = (line: AsiaLine, code: string, slug: string, ja: string, ko?: string, also?: string[]): AsiaBox => ({ slug, line, code, out: null, ja, ko, also });

export const ASIA_BOXES: AsiaBox[] = [
  p("M7", "2026-11-27", "aura-seeker", "ハドウシーカー", "파동시커", "波导探求者", ["Hadou Seeker"]),
  p("M6a", "2026-09-16", "mega-expansion-30th-celebration", "30th CELEBRATION", "30주년 셀레브레이션", "30th庆典", ["포켓몬 30주년", "30th CELEBRATION (30주년 셀레브레이션)"]),
  p("M6", "2026-07-31", "storm-emeralda", "ストームエメラルダ", "스톰에메랄다", "绿宝石风暴"),
  p("M5", "2026-05-22", "abyss-eye", "アビスアイ", "어비스아이", "深渊之瞳"),
  p("M4", "2026-03-13", "ninja-spinner", "ニンジャスピナー", "닌자스피너", "忍者飞旋"),
  p("M3", "2026-01-23", "nihil-zero", "ムニキスゼロ", "니힐제로", "虚无归零", ["무니키스 제로", "Munikis Zero"]),
  p("M2a", "2025-11-28", "mega-dream-ex", "MEGAドリームex", "MEGA 드림 ex", "超级进化梦想ex", ["메가드림 ex", "メガドリームex"]),
  p("M2", "2025-09-26", "inferno-x", "インフェルノX", "인페르노X", "烈狱狂火X"),
  p("M1L", "2025-08-01", "mega-brave", "メガブレイブ", "메가브레이브", "超级勇气"),
  p("M1S", "2025-08-01", "mega-symphonia", "メガシンフォニア", "메가심포니아", "超级交响乐"),
  p("SV11B", "2025-06-06", "black-bolt", "ブラックボルト", "블랙볼트"),
  p("SV11W", "2025-06-06", "white-flare", "ホワイトフレア", "화이트플레어"),
  p("SV10", "2025-04-18", "glory-of-team-rocket", "ロケット団の栄光", "로켓단의영광"),
  p("SV9a", "2025-03-14", "heat-wave-arena", "熱風のアリーナ", "열풍의아레나"),
  p("SV9", "2025-01-24", "battle-partners", "バトルパートナーズ", "배틀파트너즈"),
  p("SV8a", "2024-12-06", "terastal-fest-ex", "テラスタルフェスex", "테라스탈 페스타 ex"),
  p("SV8", "2024-10-18", "super-electric-breaker", "超電ブレイカー", "초전브레이커", undefined, ["초전브레이크"]),
  p("SV7a", "2024-09-13", "paradise-dragona", "楽園ドラゴーナ", "낙원드래고나"),
  p("SV7", "2024-07-19", "stellar-miracle", "ステラミラクル", "스텔라미라클"),
  p("SV6a", "2024-06-07", "night-wanderer", "ナイトワンダラー", "나이트원더러"),
  p("SV2a", "2023-06-16", "pokemon-card-151", "ポケモンカード151", "포켓몬 카드 151", undefined, ["포켓몬 151", "Pokemon Card 151", "151 Box"]),
  n("op", "OP18", "the-dominance-of-god-booster-box", "神の支配"),
  n("op", "OP17", "the-worlds-strongest-warriors-booster-box", "世界最強の戦士"),
  n("op", "OP16", "the-time-of-battle-booster-box", "決戦の刻"),
  n("op", "OP15", "adventure-on-kamis-island-booster-box", "神の島の冒険", "신의 섬 모험"),
  n("op", "OP14", "the-azure-seas-seven-booster-box", "蒼海の七傑", "창해의 칠걸"),
  n("op", "OP13", "carrying-on-his-will-booster-box", "受け継がれる意志", "계승되는 의지"),
  n("op", "OP12", "legacy-of-the-master-booster-box", "師弟の絆", "사제의 연"),
  n("op", "OP11", "a-fist-of-divine-speed-booster-box", "神速の拳", "신속의 권"),
  n("op", "OP10", "royal-blood-booster-box", "王族の血統", "왕족의 혈통"),
  n("op", "OP09", "emperors-in-the-new-world-booster-box", "新たなる皇帝", "새로운 황제"),
  n("op", "OP08", "two-legends-booster-box", "二つの伝説", "두 전설"),
  n("op", "OP06", "wings-of-the-captain-booster-box", "双璧の覇者"),
  n("op", "EB05", "extra-booster-one-piece-heroines-edition-vol-2-booster-box", "Heroines Edition Vol.2"),
  n("op", "EB03", "extra-booster-one-piece-heroines-edition-box", "Heroines Edition"),
  n("op", "PRB02", "premium-booster-vol-2-booster-box", "ONE PIECE CARD THE BEST vol.2", undefined, ["ONE PIECE CARD THE BEST 2"]),
  n("fw", "FB12", "reach-the-god-booster-box", "REACH THE GOD"),
  n("fw", "FB11", "brightness-of-hope-booster-box", "BRIGHTNESS OF HOPE"),
  n("fw", "FB10", "cross-force-booster-box", "CROSS FORCE"),
  n("fw", "FB09", "dual-evolution-booster-box", "DUAL EVOLUTION"),
  n("fw", "FB08", "saiyans-pride-booster-box", "誇り高き戦闘民族"),
  n("fw", "FB07", "wish-for-shenron-booster-box", "神龍への願い"),
  n("gun", "GD06", "stardust-trails-booster-box", "Stardust Trails"),
  n("gun", "GD05", "freedom-ascension-booster-box", "Freedom Ascension", "프리덤 어센션"),
  n("gun", "EB01", "eternal-nexus-booster-box", "Eternal Nexus"),
  n("gun", "GD04", "phantom-aria-booster-box", "Phantom Aria"),
  n("gun", "GD03", "steel-requiem-booster-box", "Steel Requiem"),
];
export const asiaBox = (slug: string) => ASIA_BOXES.find((b) => b.slug === slug) ?? null;

/** The games, by the same address as the English game page. */
export const ASIA_GAMES: { slug: string; line: AsiaLine; ja: string; ko: string; zh: string }[] = [
  { slug: "pokemon-japan", line: "pkj", ja: "ポケモンカード", ko: "포켓몬 카드", zh: "宝可梦卡牌" },
  { slug: "one-piece", line: "op", ja: "ワンピースカード", ko: "원피스 카드게임", zh: "航海王卡牌" },
  { slug: "dragon-ball-super-fusion-world", line: "fw", ja: "ドラゴンボール フュージョンワールド", ko: "드래곤볼 퓨전월드", zh: "龙珠 Fusion World" },
  { slug: "gundam-card-game", line: "gun", ja: "ガンダムカードゲーム", ko: "건담 카드게임", zh: "高达卡牌" },
];
export const asiaGame = (line: AsiaLine) => ASIA_GAMES.find((g) => g.line === line)!;

/** Boxes printed in Simplified Chinese that shops outside China sell: one table on the Chinese home page, no page each. */
export const CN_BOXES: { id: string; code: string; zh: string; re: RegExp }[] = [
  { id: "cbb7c", code: "CBB7C", zh: "宝石包 第七弹", re: /(젬팩|gem pack)\s*vol\.?\s*7\b/i },
  { id: "cbb3c", code: "CBB3C", zh: "宝石包 第三弹", re: /(젬팩|gem pack)\s*vol\.?\s*3\b/i },
  { id: "cbb2c", code: "CBB2C", zh: "宝石包 第二弹", re: /(젬팩|gem pack)\s*vol\.?\s*2\b/i },
  { id: "csv10.5c", code: "CSV10.5C", zh: "黑雷奔流", re: /블랙\s*볼트|csv10\.5c/i },
  { id: "csv10.6c", code: "CSV10.6C", zh: "白焰迸涌", re: /화이트\s*플레어|csv10\.6c/i },
];
