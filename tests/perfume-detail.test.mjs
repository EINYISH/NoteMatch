import test from "node:test";
import assert from "node:assert/strict";
import { load, profile, dictionary } from "./perfume-fixtures.mjs";

const stages = ["top", "middle", "base"];
const { canShowBlotter, detailNotes } = load("detail/notes.ts", {
  "@/lib/notes": dictionary,
  "../visual/types": { stages },
});
const mapping = load("blotter/mapping.ts", { "../visual/profile": profile });
const { notePalette } = load("blotter/notePalette.ts", {
  "../visual/types": { stages },
  "./mapping": mapping,
});
const { pigmentAt } = load("blotter/paint.ts");
const positions = load("blotter/positions.ts");
const { guidesFor } = load("blotter/guides.ts", { "./positions": positions });

test("전체 원료를 보존하면서 중복을 제외하고 단계별 세 색만 선택한다", () => {
  const base = Object.freeze(["버번 바닐라", "앰버", "화이트 머스크", "벤조인"]);
  const notes = { top: ["배", "페어", "통카 빈", "라벤더", "베르가못"], middle: [" "], base };
  const { selected, available, layers } = detailNotes(notes);
  assert.deepEqual(available, ["top", "base"]);
  assert.deepEqual(layers[0], ["#C4D886", "#643B32", "#9384CA"]);
  assert.equal(layers[1].length, 3);
  assert.deepEqual(selected.base, base.slice(0, 3));
  assert.equal(notes.base[3], "벤조인");
  assert.deepEqual(Object.keys(notePalette(notes)).sort(), ["deep", "light", "tones"]);
  assert.equal(notePalette(notes).tones.length, 3);
});

test("미들만 있는 상품과 미등록 원료 및 빈 상품을 구분한다", () => {
  const empty = { top: [], middle: [], base: [] };
  assert.deepEqual(detailNotes(empty).available, []);
  assert.deepEqual(detailNotes(empty).layers, []);
  assert.equal(notePalette(empty), null);
  const one = detailNotes({ ...empty, middle: ["신규 원료"] });
  assert.deepEqual(one.available, ["middle"]);
  assert.deepEqual(one.layers, [["#AC917C"]]);
});

test("시안의 보정 사진 아홉 장을 가져오지 않고 상품 사진과 선택 버튼을 사용한다", () => {
  for (const id of [4, 7, 8, 10, 11, 12, 14, 16, 82]) {
    assert.equal(canShowBlotter(id, "original.webp", "original.webp"), false);
    assert.equal(canShowBlotter(id, null, "original.webp"), false);
    assert.equal(canShowBlotter(id, "cutout.webp", "original.webp"), true);
  }
  assert.equal(canShowBlotter(18, "original.webp", "original.webp"), true);
});

test("시향지의 왼쪽 위, 오른쪽 위, 아래에서 원료색을 각각 보존한다", () => {
  const { pigments } = mapping.inkFor(["다마스크 로즈", "센티폴리아 로즈", "카모마일"]);
  const sample = (u, v, colors = pigments) => pigmentAt({ u, v, fiber: 0 }, colors);
  assert.deepEqual(sample(-0.65, 0.28), pigments[0]);
  assert.deepEqual(sample(0.65, 0.28), pigments[1]);
  assert.deepEqual(sample(0, 0.9), pigments[2]);
  assert.deepEqual(sample(0, 0, pigments.slice(0, 1)), pigments[0]);
  assert.deepEqual(sample(0.5, 0.9, pigments.slice(0, 2)), pigments[1]);
  assert.notDeepEqual(sample(0, 0.5), pigments[0]);
});

test("병 윤곽에 맞춰 선 길이를 조절하고 신규 병은 기본 높이를 쓴다", () => {
  const prev = globalThis.document;
  try {
    const data = new Uint8ClampedArray(200 * 400 * 4);
    for (let y = 0; y < 400; y++) {
      for (let x = y < 180 ? 62 : 5; x < 180; x++) data[4 * (y * 200 + x) + 3] = 255;
    }
    globalThis.document = {
      createElement: () => ({ getContext: () => ({ drawImage() {}, getImageData: () => ({ data }) }) }),
    };
    const box = { left: 0, top: 0, x: 200, y: 173, w: 100, h: 200, scale: 1 };
    for (const id of [...Object.keys(positions.heights), 9999]) {
      const { buttons } = guidesFor({}, id, box);
      const [a, b, c] = buttons.map(v => parseFloat(v.top));
      assert.ok(a < b && b < c);
      assert.ok(parseFloat(buttons[0]["--reach"]) > parseFloat(buttons[2]["--reach"]));
    }
  } finally {
    if (prev === undefined) delete globalThis.document;
    else globalThis.document = prev;
  }
});
