// node --test tests/home-notes.test.mjs
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import test from "node:test";
import { dictionary, load } from "./perfume-fixtures.mjs";

const { homeNotes } = load("../../lib/home-notes.ts", {
  "@/lib/notes": dictionary,
  "@/components/perfume/blotter/photo": { blotterPhoto: (p) => p.cutout_image_url },
});

let id = 0;
const perfume = (brand, top, rest = {}) => ({
  id: ++id, name: "향수" + id, brand_name: brand, price: 100000, status: "ON_SALE",
  image_url: null, cutout_image_url: "/bottle.webp", scent_families: [],
  top_notes: top, middle_notes: [], base_notes: [], ...rest,
});
const pickIds = (perfumes, note) =>
  homeNotes(perfumes).find((n) => n.name === note)?.picks.map((p) => p.id);

test("노트가 두드러지는 향수를 먼저, 브랜드가 겹치지 않게 세 개 고른다", () => {
  const mixed = perfume("가", ["로즈", "배"]);
  const pure = perfume("나", ["다마스크 로즈"]);
  const sameBrand = perfume("나", ["로즈"]);
  const third = perfume("다", ["로즈", "배", "사과"]);
  assert.deepEqual(pickIds([mixed, pure, sameBrand, third], "로즈"), [pure.id, mixed.id, third.id]);
  // 카드에 보이는 첫 노트인 향수가 먼저다
  const second = perfume("라", ["배", "로즈"]);
  assert.deepEqual(pickIds([second, third], "로즈"), [third.id, second.id]);
  // 브랜드가 모자라면 같은 브랜드로 채운다
  assert.deepEqual(pickIds([mixed, pure, sameBrand], "로즈"), [pure.id, mixed.id, sameBrand.id]);
});

test("이름만 비슷한 노트, 품절, 투명 사진이 없는 향수는 보여 주지 않는다", () => {
  const list = [
    perfume("가", ["로즈마리"]),
    perfume("나", ["로즈"], { status: "SOLD_OUT" }),
    perfume("다", ["로즈"], { cutout_image_url: null }),
  ];
  assert.deepEqual(homeNotes(list), []);
});

test("개수는 검색 화면처럼 이름, 브랜드, 노트의 부분 일치로 센다", () => {
  const list = [
    perfume("가", ["로즈"]),
    perfume("나", ["튜베로즈"]),
    perfume("다", ["배"], { name: "레드 로즈" }),
    perfume("라", ["배"]),
  ];
  assert.equal(homeNotes(list).find((n) => n.name === "로즈").count, 3);
});

test("모든 노트에 색과 시향지 사진이 있다", () => {
  const names = "프리지아 오렌지 로즈 라벤더 무화과 베르가못 바닐라 샌달우드 시더우드 커피".split(" ");
  const notes = homeNotes([perfume("가", names)]);
  assert.deepEqual(notes.map((n) => n.name), names);
  for (const { name, color, image } of notes) {
    assert.equal(color, dictionary.resolveNote(name).color);
    assert.ok(existsSync(new URL("../public" + image, import.meta.url)), image);
  }
});
