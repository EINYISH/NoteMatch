import assert from "node:assert/strict";
import test from "node:test";
import { dictionary, load } from "./perfume-fixtures.mjs";

const validators = load("../../lib/validators.ts");
const photo = load("blotter/photo.ts");
const { homeFamilies } = load("../../lib/home-families.ts", {
  "@/lib/notes": dictionary, "@/lib/validators": validators,
  "@/components/perfume/blotter/photo": photo,
});
let id = 200;
const perfume = (name, families, extra = {}) => ({
  id: ++id, name, brand_name: name, status: "ON_SALE", scent_families: families,
  image_url: "/bottle.webp", cutout_image_url: "/cutout.webp", ...extra,
});

test("7개 향조는 공통 선택지를 따르고 대표 노트 색은 현재 JSON에서 읽는다", () => {
  const rows = homeFamilies([]);
  assert.deepEqual(rows.map(r => r.name), validators.SCENT_FAMILIES);
  for (const row of rows) {
    assert.equal(row.notes.length, 3);
    assert.deepEqual(row.colors, row.notes.map(note => dictionary.resolveNote(note).color));
    assert.equal(row.color, row.colors[0]);
    assert.equal(row.featured, null);
  }
});

test("복수 향조, 숨김 제외, 판매 중 추천, 실제 누끼 우선", () => {
  const one = perfume("하나", ["플로럴", "우디"]);
  const two = perfume("둘", ["플로럴"], {cutout_image_url: null});
  const sold = perfume("품절", ["플로럴"], {status: "SOLD_OUT"});
  const hidden = perfume("숨김", ["플로럴"], {status: "HIDDEN"});
  const rows = homeFamilies([two, one, sold, hidden]);
  const floral = rows.find(r => r.name === "플로럴");
  const woody = rows.find(r => r.name === "우디");
  assert.equal(floral.count, 3);
  assert.deepEqual(floral.picks.map(p => p.id), [one.id, two.id]);
  assert.equal(floral.featured.id, one.id);
  assert.deepEqual(woody.picks.map(p => p.id), [one.id]);
});
