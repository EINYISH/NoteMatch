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

test("7개 향조는 공통 선택지를 빠짐없이 쓰되 프레시·머스크를 맨 뒤에 두고, 대표 노트 색은 현재 JSON에서 읽는다", () => {
  const rows = homeFamilies([]);
  assert.deepEqual(rows.map(r => r.name), ["플로럴", "우디", "구르망", "시트러스", "프루티", "그린", "프레시·머스크"]);
  assert.deepEqual(rows.map(r => r.name).sort(), [...validators.SCENT_FAMILIES].sort());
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

test("관리자가 추천한 향수를 향별 추천에 먼저 보여 주고 남는 자리는 다른 브랜드로 채운다", () => {
  const a = perfume("가", ["플로럴"], { brand_name: "A" });
  const b = perfume("나", ["플로럴"], { brand_name: "B" });
  const c = perfume("다", ["플로럴"], { brand_name: "A", is_recommended: true });
  const d = perfume("라", ["플로럴"], { brand_name: "A", is_recommended: true, cutout_image_url: null });
  const sold = perfume("품절", ["플로럴"], { is_recommended: true, status: "SOLD_OUT" });
  const woody = perfume("우디", ["우디"], { is_recommended: true });
  const floral = homeFamilies([a, b, c, d, sold, woody]).find(r => r.name === "플로럴");
  assert.deepEqual(floral.picks.map(p => p.id), [c.id, d.id, b.id]);
});
