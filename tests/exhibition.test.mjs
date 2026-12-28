// node --test tests/exhibition.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import { load } from "./perfume-fixtures.mjs";

const { brandExhibition, BRAND_INTROS } = load("../../lib/exhibition.ts");

const perfume = (id, brand, rest = {}) => ({
  id, brand_id: brand.length * 100 + brand.charCodeAt(0), brand_name: brand, name: "향수" + id,
  price: 100000, status: "ON_SALE", scent_families: [], ...rest,
});
const ids = (perfumes) => perfumes.map((p) => p.id);

test("향수가 3개 이상인 브랜드만 가나다순으로 보여 준다", () => {
  const list = [
    ...[1, 2, 3].map((id) => perfume(id, "하늘")),
    ...[4, 5].map((id) => perfume(id, "나무")),
    ...[6, 7, 8, 9].map((id) => perfume(id, "가람")),
  ];
  const brands = brandExhibition(list);
  assert.deepEqual(brands.map((b) => b.name), ["가람", "하늘"]);
  // 먼저 3개, 나머지는 모두 보기. 고른 향수가 없으면 받은 순서 그대로다
  assert.deepEqual(ids(brands[0].featured), [6, 7, 8]);
  assert.deepEqual(ids(brands[0].rest), [9]);
  assert.equal(brands[0].text, undefined);
  assert.deepEqual(brandExhibition([]), []);
});

test("고른 향수를 먼저 보여 주고, 숨겨서 없는 향수의 자리는 다음 향수로 채운다", () => {
  const [first, second, third] = BRAND_INTROS["디올"].featured;
  const list = [900, 901, third, second, first].map((id) => perfume(id, "디올"));
  const [dior] = brandExhibition(list);
  assert.equal(dior.text, BRAND_INTROS["디올"].text);
  assert.deepEqual(ids(dior.featured), [first, second, third]);
  assert.deepEqual(ids(dior.rest), [900, 901]);

  const [hidden] = brandExhibition(list.filter((p) => p.id !== second));
  assert.deepEqual(ids(hidden.featured), [first, third, 900]);
  assert.deepEqual(ids(hidden.rest), [901]);
});

test("향조는 많은 순으로 3개, 가격은 가장 낮은 값과 높은 값을 적는다", () => {
  const [brand] = brandExhibition([
    perfume(1, "가람", { price: 30000, scent_families: ["우디", "그린"] }),
    perfume(2, "가람", { price: 90000, scent_families: ["플로럴", "우디"] }),
    perfume(3, "가람", { price: 50000, scent_families: ["플로럴", "우디", "구르망"] }),
  ]);
  assert.deepEqual(brand.families, ["우디", "플로럴", "그린"]);
  assert.deepEqual([brand.minPrice, brand.maxPrice], [30000, 90000]);
});
