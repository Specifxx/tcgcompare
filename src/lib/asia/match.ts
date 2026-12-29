import { ASIA_BOXES, CN_BOXES, type AsiaBox, type AsiaLine } from "./catalog";

// Which box a shop's title is, and in which language it is printed. A title is read whole and refused when anything in it says "not one
// new, sealed, whole booster box". A wrong match is worse than none: rules may only refuse (tests/asia-match.test.ts, real shop titles).

export type Edition = "ja" | "ko" | "cn";
export interface Match {
  box: AsiaBox;
  edition: Edition;
}

const flat = (s: string) => s.normalize("NFKC").toLowerCase().replace(/[\s・:：'’"“”「」『』()[\]【】《》〈〉｢｣!！.,_-]+/g, "");

/** Never one ordinary sealed box: cases, single packs, lots, damaged boxes, sets, decks, graded cards, bundles, gifts. */
const NOT_A_BOX = [
  /カートン|카톤|\bcarton\b|\bcase\b|케이스|ケース/i,
  /낱팩|1\s*팩(?!\w)|バラ|\d+\s*パック(?!版)|単品|シュリンクなし|シュリンク無|비닐\s*없|開封済|開封品/,
  /状態\s*[a-z]|訳あり|傷|ダメージ|하자|파손|중고|中古/i,
  /デラックス|디럭스|deluxe|スペシャル|스페셜|special|セット|세트|\bset\b|프리미엄\s*덱|プレミアムデッキ/i,
  /デッキ|스타터|덱\b|deck|starter|スリーブ|슬리브|プレイマット|デッキケース|カードケース/i,
  /번들|bundle|エリート|\betb\b|엘리트|\bupc\b|포스터|tin\b|틴\b|퓨처스틱|골든\s*박스|ジャンボ/i,
  /psa|bgs|cgc|ars\s*\d/i,
  /レプリカ|オリパ|福袋|空箱|빈\s*박스|empty/i,
];
const manyBoxes = (t: string) => [...t.normalize("NFKC").replace(/[a-z]+-?\d+[a-z]?/gi, " ").matchAll(/(\d+)\s*(?:box|박스|ボックス|箱|個)/gi)].some((m) => +m[1] > 1 && !/^(151|30)$/.test(m[1]));

function editionOf(title: string, own: Edition | null): Edition | null {
  const t = title.normalize("NFKC");
  if (/英語版|海外版|北米版|アジア版|북미판|영문|영어판|\[\s*en\s*\]|english/i.test(t)) return null;
  if (/中国語|中国版|중국판|簡体|繁体|\[\s*cn\s*\]|chinese/i.test(t)) return "cn";
  if (/韓国語|韓国版|한글판|한국판|korean/i.test(t)) return "ko";
  if (/일본판|일판|日本語|日版|\[\s*jp\s*\]|japanese/i.test(t)) return "ja";
  return own;
}

const codeRe = (code: string) => {
  const m = /^([a-z]+)0*(\d+)([a-z]*)$/i.exec(code)!;
  return new RegExp(`(?<![a-z0-9])${m[1]}[- ]?0*${m[2]}${m[3]}(?![a-z0-9])`, "i");
};
/** Any set code of the game the list is for, so a title naming a code we do not list is never read by its name alone. */
const ANY_CODE: Record<AsiaLine, RegExp> = {
  pkj: /(?<![a-z0-9])(sv|sm|xy|s|m|bw)-?\d{1,2}[a-z]?\+?(?![a-z0-9])/i,
  op: /(?<![a-z0-9])(op|eb|prb|st)-?\d{1,2}(?!\d)/i,
  fw: /(?<![a-z0-9])(fb|sb|st|fs)-?\d{1,2}(?!\d)/i,
  gun: /(?<![a-z0-9])(gd|eb|st|sc)-?\d{1,2}(?!\d)/i,
};

export interface ListCtx {
  line: AsiaLine;
  /** What this shop's list is printed in when the title does not say; null refuses a title that does not. */
  edition: Edition | null;
  /** The list holds only boxes, so a title need not say "box". */
  boxesOnly?: boolean;
}

export function matchBox(title: string, ctx: ListCtx): Match | null {
  const t = title.normalize("NFKC");
  if (NOT_A_BOX.some((r) => r.test(t)) || manyBoxes(t)) return null;
  if (!ctx.boxesOnly && !/box|박스|ボックス|盒|箱/i.test(t)) return null;
  const edition = editionOf(t, ctx.edition);
  if (!edition || edition === "cn") return null;
  const line = ASIA_BOXES.filter((b) => b.line === ctx.line);
  const f = flat(t);
  const names = (b: AsiaBox) => [b.ja, b.ko, ...(b.also ?? [])].filter((x): x is string => !!x).map(flat);
  const longest = (b: AsiaBox) => Math.max(0, ...names(b).filter((x) => f.includes(x)).map((x) => x.length));
  const byCode = line.filter((b) => codeRe(b.code).test(t));
  if (byCode.length > 1) return null;
  if (byCode.length === 1) {
    // The code decides, unless the title's name is another box's.
    const other = line.find((b) => b !== byCode[0] && longest(b) > longest(byCode[0]));
    return other ? null : { box: byCode[0], edition };
  }
  if (ANY_CODE[ctx.line].test(t.replace(/vol\.?\s*\d+/gi, ""))) return null;
  const byName = line.map((b) => ({ b, n: longest(b) })).filter((x) => x.n > 0).sort((a, b) => b.n - a.n);
  if (!byName.length || (byName[1] && byName[1].n === byName[0].n)) return null;
  return { box: byName[0].b, edition };
}

/** A box printed in Simplified Chinese, for the one table on the Chinese home page. */
export function matchCn(title: string): string | null {
  const t = title.normalize("NFKC");
  if (/psa|figure|jumbo|gift|tin\b|coin|set\b|card display|traditional|carton/i.test(t) || manyBoxes(t)) return null;
  if (!/\[\s*cn\s*\]|chinese|중국판/i.test(t)) return null;
  const hits = CN_BOXES.filter((b) => b.re.test(t));
  return hits.length === 1 ? hits[0].id : null;
}
