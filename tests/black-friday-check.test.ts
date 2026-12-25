import test from "node:test";
import assert from "node:assert/strict";
import { blackFridayBoxes, blackFridayFact, blackFridayTable, thenAndNow } from "../src/lib/black-friday-check";
import { boxingDayDeals } from "../src/content/blog/boxing-day-deals";
import { renderPost } from "../src/lib/post-render";

// The Boxing Day guide's figures (2026-12-25): now against the Black Friday weekend, from change-only price points.
const d = (iso: string) => Date.parse(`${iso}T00:00:00Z`) / 86_400_000;

test("the weekend's lowest price counts, also one set before it; sold out, missing or a 40% gap does not", () => {
  assert.deepEqual(thenAndNow([[d("2026-11-20"), 10000], [d("2026-12-20"), 9000]]), { then: 10000, now: 9000 }, "set before the weekend and still standing");
  assert.deepEqual(thenAndNow([[d("2026-11-20"), 10000], [d("2026-11-28"), 8000], [d("2026-12-01"), 9500]]), { then: 8000, now: 9500 }, "the weekend's lowest");
  assert.equal(thenAndNow([[d("2026-12-01"), 9500]]), null, "not in stock that weekend");
  assert.equal(thenAndNow([[d("2026-11-20"), 10000], [d("2026-12-02"), 0]]), null, "sold out now");
  assert.equal(thenAndNow([[d("2026-11-20"), 10000], [d("2026-11-26"), 0], [d("2026-12-02"), 9000]]), null, "sold out over the weekend");
  assert.equal(thenAndNow([[d("2026-11-20"), 10000], [d("2026-12-02"), 5000]]), null, "half the price: a changed listing");
  assert.equal(thenAndNow(undefined), null);
});

test("the guide fills every figure and both tables from the committed data", () => {
  for (const c of ["US", "UK", "CA", "AU"]) {
    assert.match(blackFridayFact(c), /^\d{1,3}%$/, c);
    assert.match(blackFridayFact(c, "lower"), /^\d{1,2}%$/, c);
  }
  assert.equal(blackFridayFact("XX"), "");
  assert.match(blackFridayTable(), /href="\/games\/pokemon"/);
  assert.match(blackFridayBoxes(), /Black Friday weekend/);
  const all = renderPost(boxingDayDeals.html) + boxingDayDeals.faq!.map((f) => renderPost(f.a)).join("");
  assert.doesNotMatch(all, /\{\{|undefined|NaN/);
});
