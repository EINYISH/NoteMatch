// node --test tests/similarity.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { dictionary, load } from "./perfume-fixtures.mjs";

const baseNotes = JSON.parse(
  readFileSync(new URL("../lib/notes/base-notes.json", import.meta.url), "utf8"),
);
const { DUPE_PRICE_LIMIT, comparePerfumes, findDupes, findOriginals, isDupe, sharedNotes, unitPrice } = load("../../lib/similarity.ts", {
  "@/lib/notes": dictionary,
  "@/lib/notes/base-notes.json": { default: baseNotes },
});

let nextId = 1;
const perfume = (top, middle, base, price = DUPE_PRICE_LIMIT, volume_ml = 50) => ({
  id: nextId++, price, volume_ml, top_notes: top, middle_notes: middle, base_notes: base,
});
const dupe = (top, middle, base, price = 10000, volume_ml = 50) =>
  perfume(top, middle, base, price, volume_ml);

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
  assert.equal(comparePerfumes(a, perfume(["레몬"], ["로즈"], ["바닐라"])), 100);
  assert.equal(comparePerfumes(a, perfume(["사과"], ["자스민"], ["머스크"])), 0);
});

test("유사도는 겹치는 노트 수를 두 향수의 전체 노트 수로 나눈 비율이다", () => {
  const a = perfume(["레몬"], ["로즈", "자스민"], ["머스크"]);
  const b = perfume(["사과"], ["로즈"], ["머스크"]);
  // 전체 5개(레몬, 로즈, 자스민, 머스크, 사과) 중 로즈와 머스크 2개
  assert.equal(comparePerfumes(a, b), 40);
  assert.equal(comparePerfumes(b, a), 40);
});

test("노트가 다른 단계에 적혀 있어도 겹친 것으로 보고, 한 향수에 두 번 나와도 하나로 센다", () => {
  const a = perfume(["레몬"], ["로즈"], ["로즈"]);
  const onlyMiddle = perfume([], ["레몬", "로즈"], []);
  assert.equal(comparePerfumes(a, onlyMiddle), 100);
});

test("블랙 체리와 사워 체리처럼 같은 대표 노트와 사전 별칭은 같은 노트로 본다", () => {
  assert.equal(comparePerfumes(perfume(["블랙 체리"], [], []), perfume(["사워 체리"], [], [])), 100);
  assert.equal(comparePerfumes(perfume(["페어"], [], []), perfume(["킹 윌리엄 페어"], [], [])), 100);
});

test("비교할 노트가 없으면 NaN 대신 0이다", () => {
  const empty = perfume([], [], []);
  assert.equal(comparePerfumes(empty, perfume(["레몬"], [], [])), 0);
  assert.equal(comparePerfumes(empty, empty), 0);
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

test("듀프는 유사도 10% 이상만 높은 순으로 4개까지 고른다", () => {
  const target = perfume(["레몬"], ["로즈"], ["바닐라"]);
  const full = Array.from({ length: 3 }, () => dupe(["레몬"], ["로즈"], ["바닐라"]));
  const half = dupe(["레몬"], ["로즈"], ["머스크"]);
  const fifth = dupe(["레몬"], ["자스민"], ["머스크"]);
  const unrelated = dupe(["사과"], ["아이리스"], ["머스크"]);
  const result = findDupes(target, [target, unrelated, fifth, half, ...full]);
  assert.deepEqual(result.map((d) => d.perfume.id), [...full.map((p) => p.id), half.id]);
  assert.deepEqual(result.map((d) => d.score), [100, 100, 100, 50]);
  assert.deepEqual(findDupes(target, [target, unrelated]), []);
});

test("전체 노트 10개 중 1개가 겹치면 듀프로 보고, 11개 중 1개면 보지 않는다", () => {
  const target = perfume(["레몬"], ["로즈", "자스민"], ["바닐라", "머스크"]);
  const tenth = dupe(["레몬", "사과"], ["아이리스", "커피"], ["시더우드", "파출리"]);
  const eleventh = dupe(["레몬", "사과"], ["아이리스", "커피"], ["시더우드", "파출리", "베티버"]);
  assert.equal(comparePerfumes(target, tenth), 10);
  assert.deepEqual(findDupes(target, [target, tenth, eleventh]).map((d) => d.perfume.id), [tenth.id]);
});

test("유사도가 같으면 1ml당 가격이 낮은 향수를 먼저 보여 준다", () => {
  const notes = [["레몬"], ["로즈"], ["바닐라"]];
  const target = perfume(...notes, 200000);
  const pricier = dupe(...notes, 30000);
  const cheaper = dupe(...notes, 10000);
  assert.deepEqual(findDupes(target, [target, pricier, cheaper]).map((d) => d.perfume.id), [cheaper.id, pricier.id]);
});

test("듀프에서는 1ml당 가격이 더 높은 오리지널만 유사도 순으로 3개까지 찾는다", () => {
  const notes = [["레몬"], ["로즈"], ["바닐라"]];
  const target = dupe(...notes, 60000, 50);
  const originals = Array.from({ length: 4 }, () => perfume(...notes, 200000, 50));
  const partial = perfume(["레몬"], ["로즈"], ["머스크"], 200000, 50);
  const lowerUnit = perfume(...notes, 100000, 200);
  const otherDupe = dupe(...notes, 65000, 10);
  const unrelated = perfume(["사과"], [], [], 200000, 50);
  const find = (...rest) => {
    const all = [target, unrelated, otherDupe, lowerUnit, ...rest];
    return findOriginals(target, all).map((d) => d.perfume.id);
  };
  assert.deepEqual(find(partial, originals[0]), [originals[0].id, partial.id]);
  assert.deepEqual(find(...originals), originals.slice(0, 3).map((p) => p.id));
  assert.deepEqual(find(), []);
  assert.deepEqual(findOriginals(originals[0], [target, ...originals, unrelated]), []);
});

test("겹치는 노트는 단계가 달라도 찾고 상품에 적힌 이름을 모두 돌려준다", () => {
  const a = perfume(["블랙 체리"], ["사워 체리", "로즈"], ["머스크"]);
  const b = perfume(["머스크"], ["체리"], ["레몬"]);
  assert.deepEqual(sharedNotes(a, b), ["블랙 체리", "사워 체리", "머스크"]);
  assert.deepEqual(sharedNotes(b, a), ["머스크", "체리"]);
});
