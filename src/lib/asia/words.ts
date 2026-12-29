import type { AsiaBox, AsiaLang } from "./catalog";
import type { Edition } from "./match";

// Every word the three languages show. Written for each reader, not translated from the English pages.

export interface Words {
  html: string;
  name: string;
  tagline: string;
  /** The name of a box in this language, and what kind of thing it is. */
  boxName: (b: AsiaBox) => string;
  box: string;
  homeTitle: string;
  homeDesc: string;
  homeH1: string;
  gameTitle: (g: string) => string;
  gameH1: (g: string) => string;
  gameDesc: (g: string, n: number) => string;
  cardTitle: (g: string, n: string, code: string) => string;
  cardH1: (n: string) => string;
  cardDesc: (g: string, n: string, code: string, lead: string) => string;
  /** "As of 29 December, <box> is cheapest at <shop>, <price>". */
  lead: (o: { day: string; what: string; price: string; shop: string; country: string; shops: number }) => string;
  leadHome: (o: { day: string; boxes: number; shops: number }) => string;
  leadNone: (o: { day: string; what: string }) => string;
  what: (g: string, n: string, code: string, ed: string) => string;
  edition: Record<Edition | "en", string>;
  country: Record<"JP" | "KR" | "CA", string>;
  shop: string;
  price: string;
  stock: string;
  inStock: string;
  soldOut: string;
  best: string;
  see: string;
  ad: string;
  checkPrice: string;
  marketPrice: string;
  ebaySub: string;
  /** Beside the eBay row when it asks for one printed language. */
  ebayEd?: (ed: string) => string;
  /** Under the prices: how to buy from abroad. */
  abroadNote?: string;
  abroad?: string;
  enTitle?: string;
  enLead?: string;
  tcgSub: (ed: string) => string;
  shopsN: (n: number) => string;
  from: string;
  day: (d: Date) => string;
  readOn: (d: string) => string;
  shipNote: string;
  adNote: string;
  shipsCN: string;
  askShip: string;
  facts: string;
  code: string;
  release: string;
  game: string;
  english: string;
  otherBoxes: (g: string) => string;
  soldOutBoxes: string;
  allOf: (g: string) => string;
  worldPrices: string;
  worldPricesSub: string;
  faq: string;
  qa: [string, string][];
  home: string;
  about: string;
  cnTitle?: string;
  cnLead?: string;
  disclaimer: string;
}

const nf = (v: number) => v.toLocaleString("en-US");
/** A price in the shop's own currency, the way each language writes it. Never converted. */
export function asiaMoney(lang: AsiaLang, v: number, cur: string): string {
  if (cur === "JPY") return `${nf(v)}${{ ja: "円", ko: "엔", zh: "日元" }[lang]}`;
  if (cur === "KRW") return `${nf(v)}${{ ja: "ウォン", ko: "원", zh: "韩元" }[lang]}`;
  const d = (v / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return `${cur === "CAD" ? "C$" : "US$"}${d}`;
}
const ymd = (d: Date, tz: string) => {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: tz, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(d).map((x) => [x.type, x.value]));
  return [p.year, p.month, p.day];
};

export const WORDS: Record<AsiaLang, Words> = {
  ja: {
    html: "ja",
    name: "日本語",
    tagline: "トレカBOXの価格比較",
    boxName: (b) => b.ja,
    box: "BOX",
    homeTitle: "トレカBOXの価格比較｜ポケカ・ワンピースカードの最安値 | TCG Prices",
    homeDesc: "ポケモンカード、ワンピースカードなどの未開封BOXの価格を、国内ショップと海外の相場で比べられます。毎日更新。",
    homeH1: "トレカBOXの価格を比べる",
    gameTitle: (g) => `${g} BOXの価格比較・最安値 | TCG Prices`,
    gameH1: (g) => `${g} BOXの価格比較`,
    gameDesc: (g, n) => `${g}の未開封BOX ${n}種類の価格を国内ショップで比較。在庫のあるショップと価格を毎日確認しています。`,
    cardTitle: (g, n, c) => `${n}（${c}）BOXの最安値・在庫 | ${g}`,
    cardH1: (n) => `${n} BOXの最安値`,
    cardDesc: (g, n, c, lead) => `${lead}${g}「${n}」（${c}）の未開封BOXを、国内ショップと海外の相場で比較。`,
    lead: (o) => (o.shops > 1 ? `${o.day}時点で、${o.what}の最安値は${o.shop}の${o.price}です。在庫があるのは${o.shops}店です。` : `${o.day}時点で、${o.what}は${o.shop}に${o.price}で在庫があります。`),
    leadHome: (o) => `${o.day}時点で、在庫のある未開封BOX ${o.boxes}種類の価格を、ショップ${o.shops}店から集めています。`,
    leadNone: (o) => `${o.day}時点で、調べたショップに${o.what}の在庫はありません。`,
    what: (g, n, c, ed) => `${g}「${n}」（${c}）${ed}BOX`,
    edition: { ja: "日本語版", ko: "韓国語版", cn: "中国語版", en: "英語版" },
    country: { JP: "日本", KR: "韓国", CA: "カナダ" },
    shop: "ショップ",
    price: "価格",
    stock: "在庫",
    inStock: "在庫あり",
    soldOut: "在庫なし",
    best: "最安値",
    see: "見る",
    ad: "広告",
    checkPrice: "価格を確認",
    marketPrice: "相場",
    ebaySub: "海外の出品を検索",
    ebayEd: (ed) => `海外の出品・${ed}`,
    abroadNote: "TCGplayerとeBayの価格は米ドルです。日本への送料と、輸入時にかかる税金は含みません。日本へ発送できるかは出品者によって違います。",
    abroad: "海外",
    enTitle: "英語版ポケモンカードBOXの海外価格",
    enLead: "日本語版とは別の商品です。TCGplayerのアメリカ相場と、eBayの出品を確認できます。",
    tcgSub: (ed) => `アメリカの相場・${ed}`,
    shopsN: (n) => `${n}店に在庫`,
    from: "",
    day: (d) => {
      const [y, m, x] = ymd(d, "Asia/Tokyo");
      return `${y}年${m}月${x}日`;
    },
    readOn: (d) => `${d}に確認`,
    shipNote: "価格は各ショップの表示価格で、送料は含みません。購入前にショップのページで価格と在庫をご確認ください。",
    adNote: "「広告」の行から購入されると、当サイトに報酬が入ることがあります。並び順の最安値は国内ショップだけで決めています。",
    shipsCN: "中国へ発送可",
    askShip: "",
    facts: "商品情報",
    code: "型番",
    release: "発売日",
    game: "カードゲーム",
    english: "英語名",
    otherBoxes: (g) => `${g}のほかのBOX`,
    soldOutBoxes: "いま在庫が見つからないBOX",
    allOf: (g) => `${g}のBOXをすべて見る`,
    worldPrices: "海外ショップの価格を見る",
    worldPricesSub: "アメリカ、イギリス、カナダ、オーストラリア、EU、シンガポールのショップ価格（英語ページ）",
    faq: "よくある質問",
    qa: [
      ["TCG Pricesはお店ですか？", "いいえ。商品は販売していません。各ショップの価格と在庫を集めて比べるサイトです。購入は各ショップのページで行います。"],
      ["価格はどのくらいの頻度で更新されますか？", "ショップのページを毎日確認しています。3日以上確認できなかったショップの価格は表示しません。"],
      ["カートンや状態難のBOXは含まれますか？", "含みません。新品未開封の1BOXだけを比べています。バラパック、セット品、「状態B」などの商品は除いています。"],
      ["英語版と日本語版は分けていますか？", "はい。国内ショップの表は日本語版だけです。TCGplayerの相場が英語版のときは「英語版」と書いています。"],
      ["TCGplayerやeBayは日本から買えますか？", "はい、日本へ発送する出品者から買えます。TCGplayerでは検索欄の横の「Shipping to」でJapanを選び、eBayでは「Shipping to」が日本になっているか確認してください。送料と輸入時の税金は購入者の負担です。"],
    ],
    home: "ホーム",
    about: "運営者について（英語）",
    disclaimer: "TCG Pricesは独立した価格比較サイトです。株式会社ポケモン、バンダイなど各社とは関係ありません。商品名は各社の商標です。",
  },
  ko: {
    html: "ko",
    name: "한국어",
    tagline: "카드 박스 가격 비교",
    boxName: (b) => b.ko ?? b.ja,
    box: "박스",
    homeTitle: "포켓몬 카드·원피스 카드 박스 가격 비교 | TCG Prices",
    homeDesc: "포켓몬 카드, 원피스 카드 미개봉 박스 가격을 국내 매장과 해외 시세로 비교하세요. 한글판과 일본판을 나눠 매일 확인합니다.",
    homeH1: "카드 박스 가격 비교",
    gameTitle: (g) => `${g} 박스 가격 비교·최저가 | TCG Prices`,
    gameH1: (g) => `${g} 박스 가격 비교`,
    gameDesc: (g, n) => `${g} 미개봉 박스 ${n}종의 가격을 국내 매장에서 비교합니다. 재고와 가격을 매일 확인합니다.`,
    cardTitle: (g, n, c) => `${n} (${c}) 박스 최저가·재고 | ${g}`,
    cardH1: (n) => `${n} 박스 가격 비교`,
    cardDesc: (g, n, c, lead) => `${lead} ${g} ${n}(${c}) 미개봉 박스를 국내 매장과 해외 시세로 비교합니다.`,
    lead: (o) => (o.shops > 1 ? `${o.day} 기준 ${o.what} 최저가는 ${o.shop}의 ${o.price}입니다. 재고가 있는 매장은 ${o.shops}곳입니다.` : `${o.day} 기준 ${o.what}는 ${o.shop}에서 ${o.price}에 재고가 있습니다.`),
    leadHome: (o) => `${o.day} 기준 재고가 있는 미개봉 박스 ${o.boxes}종의 가격을 국내 매장 ${o.shops}곳에서 모았습니다.`,
    leadNone: (o) => `${o.day} 기준 확인한 매장에는 ${o.what} 재고가 없습니다.`,
    what: (g, n, c, ed) => `${g} ${n}(${c}) ${ed} 박스`,
    edition: { ja: "일본판", ko: "한글판", cn: "중국판", en: "영문판" },
    country: { JP: "일본", KR: "한국", CA: "캐나다" },
    shop: "매장",
    price: "가격",
    stock: "재고",
    inStock: "재고 있음",
    soldOut: "품절",
    best: "최저가",
    see: "보기",
    ad: "광고",
    checkPrice: "가격 확인",
    marketPrice: "시세",
    ebaySub: "해외 판매 상품 검색",
    tcgSub: (ed) => `미국 시세 · ${ed}`,
    shopsN: (n) => `매장 ${n}곳`,
    from: "",
    day: (d) => {
      const [y, m, x] = ymd(d, "Asia/Seoul");
      return `${y}년 ${m}월 ${x}일`;
    },
    readOn: (d) => `${d} 확인`,
    shipNote: "가격은 각 매장에 표시된 가격이며 배송비는 포함하지 않습니다. 구매 전에 매장 페이지에서 가격과 재고를 확인하세요.",
    adNote: "'광고' 표시가 있는 링크로 구매하시면 저희가 수수료를 받을 수 있습니다. 최저가는 국내 매장 가격만으로 정합니다.",
    shipsCN: "중국 배송 가능",
    askShip: "",
    facts: "상품 정보",
    code: "세트 번호",
    release: "일본 발매일",
    game: "카드게임",
    english: "영어 이름",
    otherBoxes: (g) => `${g}의 다른 박스`,
    soldOutBoxes: "지금 재고를 찾지 못한 박스",
    allOf: (g) => `${g} 박스 모두 보기`,
    worldPrices: "해외 매장 가격 보기",
    worldPricesSub: "미국, 영국, 캐나다, 호주, EU, 싱가포르 매장 가격 (영어 페이지)",
    faq: "자주 묻는 질문",
    qa: [
      ["TCG Prices는 판매점인가요?", "아니요. 상품을 팔지 않습니다. 여러 매장의 가격과 재고를 모아 비교하는 사이트이며, 구매는 각 매장에서 합니다."],
      ["한글판과 일본판은 어떻게 구분하나요?", "매장에 적힌 표기를 그대로 따릅니다. 두 판은 가격이 많이 달라서 표를 따로 나눴습니다. 영문판과 중국판은 이 표에 넣지 않습니다."],
      ["가격은 얼마나 자주 확인하나요?", "매장 페이지를 매일 확인합니다. 3일 넘게 확인하지 못한 매장의 가격은 보여 드리지 않습니다."],
      ["카톤이나 낱팩도 포함되나요?", "아니요. 새 미개봉 박스 1개 가격만 비교합니다. 낱팩, 카톤, 번들, 덱 세트는 뺐습니다."],
    ],
    home: "홈",
    about: "운영자 소개 (영어)",
    disclaimer: "TCG Prices는 독립 가격 비교 사이트이며 주식회사 포켓몬, 반다이 등과 관계가 없습니다. 상품 이름은 각 회사의 상표입니다.",
  },
  zh: {
    html: "zh-Hans",
    name: "简体中文",
    tagline: "卡牌整盒比价",
    boxName: (b) => b.zh ?? b.ja,
    box: "整盒",
    homeTitle: "日版宝可梦卡牌整盒比价 | TCG Prices",
    homeDesc: "比较日版和简体中文版宝可梦卡牌未拆封整盒在日本、韩国和加拿大店铺的价格，并注明能否寄往中国大陆。每天更新。",
    homeH1: "日版卡牌整盒比价",
    gameTitle: (g) => `${g}日版整盒价格比较 | TCG Prices`,
    gameH1: (g) => `${g}日版整盒比价`,
    gameDesc: (g, n) => `比较${n}款${g}日版未拆封整盒在海外店铺的价格和库存，每天核对。`,
    cardTitle: (g, n, c) => `${n}（${c}）日版整盒价格 | ${g}`,
    cardH1: (n) => `${n} 日版整盒价格`,
    cardDesc: (g, n, c, lead) => `${lead}比较${g}「${n}」（${c}）日版未拆封整盒的海外店铺价格。`,
    lead: (o) => (o.shops > 1 ? `截至${o.day}，${o.what}最低价是${o.shop}（${o.country}）的${o.price}，共有${o.shops}家店铺有货。` : `截至${o.day}，${o.what}在${o.shop}（${o.country}）有货，售价${o.price}。`),
    leadHome: (o) => `截至${o.day}，本页收录${o.boxes}款有货的未拆封整盒，价格来自${o.shops}家海外店铺。`,
    leadNone: (o) => `截至${o.day}，我们查看的店铺里${o.what}暂时没有现货。`,
    what: (g, n, c, ed) => `${ed}${g}「${n}」（${c}）整盒`,
    edition: { ja: "日版", ko: "韩版", cn: "简体中文版", en: "英文版" },
    country: { JP: "日本", KR: "韩国", CA: "加拿大" },
    shop: "店铺",
    price: "价格",
    stock: "库存",
    inStock: "有货",
    soldOut: "售罄",
    best: "最低价",
    see: "查看",
    ad: "广告",
    checkPrice: "查看价格",
    marketPrice: "行情价",
    ebaySub: "搜索海外卖家",
    tcgSub: (ed) => `美国行情 · ${ed}`,
    shopsN: (n) => `${n}家有货`,
    from: "",
    day: (d) => {
      const [y, m, x] = ymd(d, "Asia/Shanghai");
      return `${y}年${m}月${x}日`;
    },
    readOn: (d) => `${d}核对`,
    shipNote: "价格为店铺标价，未含运费和关税，我们不做汇率换算。下单前请在店铺页面确认价格、库存和能否寄到您的地址。",
    adNote: "通过标有“广告”的链接购买，我们可能获得佣金。最低价只按店铺标价排列，不受佣金影响。",
    shipsCN: "可寄往中国大陆",
    askShip: "不寄中国大陆，可寄港台",
    facts: "商品信息",
    code: "系列编号",
    release: "日本发售日",
    game: "卡牌游戏",
    english: "英文名",
    otherBoxes: (g) => `其他${g}整盒`,
    soldOutBoxes: "暂时没有找到现货的整盒",
    allOf: (g) => `查看全部${g}整盒`,
    worldPrices: "查看欧美店铺价格",
    worldPricesSub: "美国、英国、加拿大、澳大利亚、欧盟和新加坡店铺的价格（英文页面）",
    faq: "常见问题",
    qa: [
      ["TCG Prices 是店铺吗？", "不是。我们不卖卡牌，只收集各家店铺的价格和库存供您比较，购买在店铺自己的网站上完成。"],
      ["有中国大陆店铺的价格吗？", "目前没有。我们还没有找到允许读取价格的大陆独立店铺。这里收录的是日本、韩国和加拿大的独立店铺。"],
      ["哪些店铺可以寄到中国大陆？", "标有“可寄往中国大陆”的店铺，在自己的配送设置里列出了中国。运费和关税以店铺结账页面为准。"],
      ["价格多久更新一次？", "每天核对。超过三天没有核对到的店铺，价格不再显示。"],
    ],
    home: "首页",
    about: "关于我们（英文）",
    cnTitle: "海外店铺在售的简体中文版整盒",
    cnLead: "简体中文版宝可梦卡牌在韩国和加拿大店铺的标价。盒型（普通包、大包）以店铺页面为准。",
    disclaimer: "TCG Prices 是独立的比价网站，与宝可梦公司、万代等公司没有关联。商品名称是各公司的商标。",
  },
};
