// Whose prices a visitor sees first (lib/visitor-market.ts) is worked out twice: by the page's own code, and by a small script that runs
// before anything is drawn. Were the two ever to differ, a page that puts the visitor's country on top would jump after loading.
import assert from "node:assert/strict";
import test from "node:test";
import vm from "node:vm";
import { MARKETS } from "../src/lib/site-types";
import { FIRST_IN, MARKET_SCRIPT, visitorMarket } from "../src/lib/visitor-market";

interface Visit {
  zone?: string;
  saved?: string | null;
  search?: string;
  /** A browser that keeps no storage throws on every read of it. */
  noStorage?: boolean;
}

function browser({ zone = "", saved = null, search = "", noStorage = false }: Visit) {
  const localStorage = {
    getItem: (key: string) => {
      if (noStorage) throw new Error("blocked");
      return key === "market" ? saved : null;
    },
  };
  return { location: { search }, localStorage, URLSearchParams, Intl: { DateTimeFormat: () => ({ resolvedOptions: () => ({ timeZone: zone }) }) } };
}

/** What the script writes on the element it stands in. */
function byScript(visit: Visit): string | undefined {
  let written: string | undefined;
  const parentNode = { setAttribute: (name: string, value: string) => { assert.equal(name, "data-market"); written = value; } };
  vm.runInNewContext(MARKET_SCRIPT, { ...browser(visit), document: { currentScript: { parentNode } } });
  return written;
}

/** What the page's own code says in the same browser. */
function byPage(visit: Visit): string {
  const b = browser(visit);
  const names = ["window", "localStorage", "Intl"] as const;
  const before = names.map((n) => Object.getOwnPropertyDescriptor(globalThis, n));
  const now = { window: { location: b.location }, localStorage: b.localStorage, Intl: b.Intl };
  for (const n of names) Object.defineProperty(globalThis, n, { value: now[n], configurable: true, writable: true });
  try {
    return visitorMarket();
  } finally {
    names.forEach((n, i) => (before[i] ? Object.defineProperty(globalThis, n, before[i]!) : Reflect.deleteProperty(globalThis, n)));
  }
}

const CASES: [Visit, string][] = [
  [{ zone: "Europe/London" }, "UK"],
  [{ zone: "Australia/Perth" }, "AU"],
  [{ zone: "Asia/Singapore" }, "SG"],
  [{ zone: "America/Toronto" }, "CA"],
  [{ zone: "America/St_Johns" }, "CA"],
  [{ zone: "Europe/Berlin" }, "EU"],
  [{ zone: "America/New_York" }, "US"],
  [{ zone: "Asia/Shanghai" }, "US"],
  [{ zone: "" }, "US"],
  // The visitor's own choice goes before the time zone, the link's region before both.
  [{ zone: "Europe/London", saved: "CA" }, "CA"],
  [{ zone: "Europe/London", saved: "XX" }, "UK"],
  [{ zone: "Europe/London", saved: "CA", search: "?utm_source=reddit&m=au" }, "AU"],
  [{ zone: "Europe/London", search: "?m=nowhere" }, "UK"],
  [{ zone: "Australia/Sydney", noStorage: true }, "AU"],
  [{ zone: "Australia/Sydney", noStorage: true, search: "?m=UK" }, "UK"],
];

test("the script and the page agree on whose prices come first", () => {
  for (const [visit, market] of CASES) {
    assert.equal(byPage(visit), market, `page: ${JSON.stringify(visit)}`);
    assert.equal(byScript(visit), market, `script: ${JSON.stringify(visit)}`);
  }
});

test("every market can stand first", () => {
  for (const m of MARKETS) assert.equal(FIRST_IN[m], `group-data-[market=${m}]/countries:order-first`);
});
