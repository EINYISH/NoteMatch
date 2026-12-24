// node --test tests/perfume-visual.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";

function load(filename) {
  const source = readFileSync(new URL("../components/perfume/visual/" + filename, import.meta.url), "utf8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
  });
  const result = {};
  new Function("exports", outputText)(result);
  return result;
}

const { motionFor, layerFor } = load("profile.ts");
const { findBottle } = load("bottle.ts");
const { drawLayer } = load("render.ts");

test("우디 단일값, 머르 앤 통카 단순 평균과 향조 순서", () => {
  assert.deepEqual(motionFor(["우디"]), [40, 30, 90, 60, 20, 50]);
  const blend = [65, 60, 55, 55, 20, 70];
  assert.deepEqual(motionFor(["우디", "구르망"]), blend);
  assert.deepEqual(motionFor(["구르망", "우디", "우디", "미등록"]), blend);
  assert.deepEqual(motionFor([]), motionFor(["미등록"]));
});

test("복수 원료는 같은 비중, 미등록 원료는 중립색, 빈 단계는 효과 없음", () => {
  assert.equal(layerFor([" "]), null);
  assert.equal(layerFor([]), null);
  assert.deepEqual(layerFor(["신규"]).rgb, [172, 145, 124]);
  assert.deepEqual(layerFor(["라벤더", "라벤더", "신규"]).rgb, [171, 148, 208]);
  const a = layerFor(["라벤더", "통카 빈"]);
  const b = layerFor(["통카 빈", "라벤더"]);
  assert.deepEqual(a.rgb, [123, 91, 130]);
  assert.deepEqual(a.rgb, b.rgb);
  assert.equal(a.grain, b.grain);
});

function bitmap(width = 100, height = 100) {
  return { width, height, data: new Uint8ClampedArray(width * height * 4) };
}

function fill(image, x, y, width, height, value) {
  for (let j = y; j < y + height; j++) {
    for (let i = x; i < x + width; i++) {
      image.data.set([value, value, value, 255], (j * image.width + i) * 4);
    }
  }
}

test("투명 여백을 뺀 병의 좌표와 명도를 찾는다", () => {
  const photo = bitmap();
  assert.equal(findBottle(photo), null);
  fill(photo, 32, 10, 36, 85, 44);
  assert.deepEqual(findBottle(photo), { x: .32, y: .1, width: .36, height: .85, light: false });
});

test("시안처럼 가장자리까지 잘라낸 투명 사진은 흰 병도 인식한다", () => {
  const photo = bitmap(45, 100);
  fill(photo, 12, 0, 21, 25, 70);
  fill(photo, 0, 25, 45, 75, 255);
  assert.deepEqual(findBottle(photo), { x: 0, y: 0, width: 1, height: 1, light: true });
});

test("흰 배경에서 옆 사진을 제외하고, 전면 배경이면 생략한다", () => {
  const photo = bitmap();
  fill(photo, 0, 0, 100, 100, 255);
  fill(photo, 19, 14, 30, 72, 210);
  fill(photo, 64, 55, 24, 30, 55);
  assert.deepEqual(findBottle(photo), { x: .19, y: .14, width: .30, height: .72, light: true });
  fill(photo, 0, 0, 100, 100, 120);
  assert.equal(findBottle(photo), null);
});

test("직사각형 사진의 회색 배경과 가장자리 보조 사진을 제외한다", () => {
  const photo = bitmap(100, 120);
  fill(photo, 0, 0, 100, 120, 232);
  fill(photo, 16, 25, 30, 80, 90);
  fill(photo, 64, 0, 36, 120, 55);
  assert.deepEqual(findBottle(photo), { x: .16, y: 25 / 120, width: .3, height: 80 / 120, light: false });
});

test("동일 조건의 재현성, 일곱 향조의 차이, 확산 후에도 계속 움직이는지 확인한다", () => {
  const notes = layerFor(["라벤더"]);
  function frame(family, seconds) {
    const image = bitmap(48, 40);
    drawLayer(image, motionFor([family]), notes, false, seconds);
    assert.ok(image.data.some((v, i) => i % 4 === 3 && v > 0));
    return Buffer.from(image.data).toString("base64");
  }
  const families = ["플로럴", "우디", "프레시·머스크", "구르망", "시트러스", "프루티", "그린"];
  assert.equal(new Set(families.map((name) => frame(name, 2))).size, 7);
  assert.equal(frame("우디", 2), frame("우디", 2));
  assert.notEqual(frame("우디", 2), frame("우디", 3));
});
