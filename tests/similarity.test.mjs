// node --test tests/similarity.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { dictionary, load } from "./perfume-fixtures.mjs";

const baseNotes = JSON.parse(
  readFileSync(new URL("../lib/notes/base-notes.json", import.meta.url), "utf8"),
);
const { DUPE_PRICE_LIMIT, comparePerfumes, findDupes, isDupe, sharedNotes, unitPrice } = load("../../lib/similarity.ts", {
  "@/lib/notes": dictionary,
  "@/lib/notes/base-notes.json": { default: baseNotes },
});

let nextId = 1;
const perfume = (top, middle, base, price = DUPE_PRICE_LIMIT, volume_ml = 50) => ({
  id: nextId++, price, volume_ml, top_notes: top, middle_notes: middle, base_notes: base,
});
const dupe = (top, middle, base, price = 10000, volume_ml = 50) =>
  perfume(top, middle, base, price, volume_ml);
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} ≠ ${expected}`);

test("대표 노트 묶음은 사전에 있는 이름만 쓰고 한 노트를 두 번 묶지 않는다", () => {
  const members = Object.values(baseNotes).flat();
  assert.equal(new Set(members).size, members.length);
  for (const [base, names] of Object.entries(baseNotes)) {
    assert.ok(!members.includes(base), base);
    for (const name of [base, ...names]) assert.equal(dictionary.resolveNote(name)?.name, name);
  }
});

test("노트 구성이 같으면 100, 겹치는 노트가 없으면 0이다", () => {
  const a = perfume(["레몬"], ["로즈"], ["바닐라"]);
  const same = perfume(["레몬"], ["로즈"], ["바닐라"]);
  const other = perfume(["사과"], ["자스민"], ["머스크"]);
  const all = [a, same, other];
  near(comparePerfumes(a, same, all), 100);
  near(comparePerfumes(a, other, all), 0);
});

test("블랙 체리와 사워 체리처럼 같은 대표 노트는 같은 노트로 본다", () => {
  const a = perfume(["블랙 체리"], [], []);
  const b = perfume(["사워 체리"], [], []);
  near(comparePerfumes(a, b, [a, b, perfume(["레몬"], [], [])]), 100);
});

test("사전 별칭은 대표명과 같은 노트로 본다", () => {
  const a = perfume(["페어"], [], []);
  const b = perfume(["킹 윌리엄 페어"], [], []);
  near(comparePerfumes(a, b, [a, b, perfume(["레몬"], [], [])]), 100);
});

test("단계 비중을 노트 수로 나누고 희귀도를 곱해 코사인으로 비교한다", () => {
  const a = perfume(["레몬"], ["로즈", "자스민"], ["머스크"]);
  const b = perfume([], ["로즈"], ["머스크"]);
  const c = perfume([], [], ["머스크"]);
  const d = perfume(["사과"], [], []);
  // 향수 4개 중 레몬 1, 로즈 2, 자스민 1, 머스크 3개
  const [lemon, rose, jasmine, musk] = [25 * Math.log(4), 17.5 * Math.log(2), 17.5 * Math.log(4), 40 * Math.log(4 / 3)];
  const roseB = 35 * Math.log(2);
  const expected = (100 * (rose * roseB + musk * musk)) /
    (Math.hypot(lemon, rose, jasmine, musk) * Math.hypot(roseB, musk));
  near(comparePerfumes(a, b, [a, b, c, d]), expected);
});

test("비교할 노트가 없으면 NaN 대신 0이다", () => {
  const empty = perfume([], [], []);
  const a = perfume(["레몬"], [], []);
  assert.equal(comparePerfumes(empty, a, [empty, a, perfume(["사과"], [], [])]), 0);
});

test("판매가가 기준 금액보다 낮으면 듀프, 기준 금액부터는 듀프가 아니다", () => {
  assert.equal(isDupe({ price: DUPE_PRICE_LIMIT - 1 }), true);
  assert.equal(isDupe({ price: DUPE_PRICE_LIMIT }), false);
});

test("듀프 중 1ml당 가격이 더 낮은 것만 찾는다", () => {
  const notes = [["레몬"], ["로즈"], ["바닐라"]];
  const target = perfume(...notes, 100000, 100);
  const cheaper = dupe(...notes, 15000, 30);
  const notDupe = perfume(...notes, 100000, 500);
  const sameUnit = dupe(...notes, 50000, 50);
  const smallButPricier = dupe(...notes, 60000, 20);
  const all = [target, notDupe, cheaper, sameUnit, smallButPricier, perfume(["사과"], [], [])];
  assert.deepEqual(findDupes(target, all).map((d) => d.perfume.id), [cheaper.id]);
  assert.equal(unitPrice(cheaper), 500);
});

test("듀프인 향수에는 더 저렴한 듀프가 있어도 듀프를 찾지 않는다", () => {
  const target = dupe(["레몬"], [], [], 60000);
  const all = [target, dupe(["레몬"], [], []), perfume(["사과"], [], [])];
  assert.deepEqual(findDupes(target, all), []);
});

test("듀프는 유사도 15% 이상만 높은 순으로 4개까지 고른다", () => {
  const target = perfume(["레몬"], ["로즈"], ["바닐라"]);
  const full = Array.from({ length: 3 }, () => dupe(["레몬"], ["로즈"], ["바닐라"]));
  const partial = dupe(["레몬"], ["로즈"], ["머스크"]);
  const dropped = dupe(["레몬"], ["자스민"], ["머스크"]);
  const unrelated = dupe(["사과"], ["아이리스"], ["머스크"]);
  const all = [target, unrelated, dropped, partial, ...full];
  const result = findDupes(target, all);
  assert.deepEqual(result.map((d) => d.perfume.id), [...full.map((p) => p.id), partial.id]);
  assert.ok(result[3].score < result[2].score);
  assert.deepEqual(findDupes(target, [target, unrelated]), []);
});

test("겹치는 노트가 있어도 유사도가 15% 미만이면 듀프가 아니다", () => {
  const target = perfume(["레몬"], ["로즈"], ["머스크"]);
  const weak = dupe(["사과"], ["아이리스"], ["머스크"]);
  const all = [target, weak, perfume(["배"], [], ["머스크"]), perfume(["체리"], [], [])];
  const score = comparePerfumes(target, weak, all);
  assert.ok(score > 0 && score < 15, String(score));
  assert.deepEqual(findDupes(target, all), []);
});

test("겹치는 노트는 단계가 달라도 찾고 상품에 적힌 이름을 모두 돌려준다", () => {
  const a = perfume(["블랙 체리"], ["사워 체리", "로즈"], ["머스크"]);
  const b = perfume(["머스크"], ["체리"], ["레몬"]);
  assert.deepEqual(sharedNotes(a, b), ["블랙 체리", "사워 체리", "머스크"]);
  assert.deepEqual(sharedNotes(b, a), ["머스크", "체리"]);
});
