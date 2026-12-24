import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";

// 프로젝트와 같은 TS 소스를 Node 테스트에서 직접 실행한다.
function load(path, imports = {}) {
  const source = readFileSync(new URL("../components/perfume/" + path, import.meta.url), "utf8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
  });
  const result = {};
  new Function("exports", "require", outputText)(result, (key) => imports[key]);
  return result;
}
const mapping = load("blotter/mapping.ts", {
  "../visual/profile": load("visual/profile.ts"),
});
const { recipe, inkFor, placement } = mapping;
const { blotterPhoto } = load("blotter/photo.ts");

test("전체 시안에서 DB ID, 빈 단계, 원료 목록과 노트 색을 상품별로 유지한다", () => {
  const preview = "../../app/preview/blotter/design/";
  const imports = { "@/components/perfume/blotter/mapping": mapping };
  const palette = load(preview + "notePalette.ts", imports);
  const { catalogHtml } = load(preview + "catalogHtml.ts", {
    ...imports,
    "./notePalette": palette,
    "next/image": { getImageProps: (props) => ({ props }) },
  });
  const source = readFileSync(new URL("../design/NoteMatch.html", import.meta.url), "utf8");
  const row = {
    id: 110, brand: "춘몽", name: "테스트 & 샘플", families: ["시트러스", "프레시·머스크"],
    src: "/110.webp", top: [], middle: ["마린 노트", "시트러스"], base: [], price: 15000, volume: 15,
  };
  const html = catalogHtml(source, [row, { ...row, id: 116, src: "/116.webp" }]);
  const { items, photos } = JSON.parse(html.match(/const \{makers,families,items,photos\}=(.+);/)[1]);
  assert.deepEqual(items.map((p) => p.dbId), [110, 116]);
  assert.deepEqual(photos, ["/110.webp", "/116.webp"]);
  assert.deepEqual(items[0].tags, row.families);
  assert.deepEqual(items[0].notes, row.middle);
  assert.deepEqual(items[0].labels, ["", "마린 노트 · 시트러스", ""]);
  assert.equal(items[0].name, "테스트 &amp; 샘플");
  assert.deepEqual(items[0].tones.slice(0, 3), palette.notePalette(row).tones);
  assert.doesNotMatch(html, /data:image\/webp;base64/);
});

test("누끼 주소가 있으면 상품 ID와 관계없이 사용하고 원본은 유지한다", () => {
  const url = "https://example.supabase.co/storage/v1/object/public/perfume-cutouts/083.webp";
  for (const id of [18, 83, 999]) {
    const row = Object.freeze({ id, image_url: "original.jpg", cutout_image_url: url });
    assert.equal(blotterPhoto(row), url);
    assert.equal(row.image_url, "original.jpg");
  }
});

test("별도 누끼가 없을 때 확인한 투명 원본만 표시한다", () => {
  const photo = { image_url: "original.webp", cutout_image_url: null };
  assert.equal(blotterPhoto({ ...photo, id: 18 }), photo.image_url);
  assert.equal(blotterPhoto({ ...photo, id: 18, image_url: null }), null);
  assert.equal(blotterPhoto({ ...photo, id: 82 }), null);
  assert.equal(blotterPhoto({ ...photo, id: 115, cutout_image_url: " " }), null);
});

test("기준 향조 조합의 그림과 진행 시간", () => {
  for (const [families, outer, inside, end] of [
    [["구르망", "우디"], "방울", "나뭇결", 4.1],
    [["그린", "우디"], "잎", "나뭇결", 3.25],
    [["플로럴", "프루티"], "열매", "꽃맥", 2.95],
  ]) {
    const result = recipe(families);
    assert.equal(result.outer, outer);
    assert.equal(result.inside, inside);
    assert.ok(Math.abs(result.duration - end) < 1e-6);
  }
});

test("단일 향조와 모든 두 향조의 순서, 중복, 미등록 입력", () => {
  const names = ["플로럴", "우디", "프루티", "프레시·머스크", "그린", "시트러스", "구르망"];
  for (const a of names) {
    const single = recipe([a]);
    assert.equal(single.first, a);
    assert.equal(single.last, a);
    for (const b of names) {
      assert.deepEqual(recipe([a, b]), recipe([b, a, b, "새 향조"]));
    }
  }
  assert.equal(recipe(["새 향조"]).outer, "번짐");
});

test("한 색, 두 색, 세 색, 빈 단계와 미등록 원료", () => {
  assert.equal(inkFor([]), null);
  const tonka = inkFor(["통카 빈", "통카 빈"]);
  assert.deepEqual(tonka.a, [75, 34, 51]);
  assert.deepEqual(tonka.a, tonka.b);
  const duo = inkFor(["그린 노트", "코코넛"]);
  assert.notDeepEqual(duo.a, duo.b);
  const names = ["카모마일", "센티폴리아 로즈", "다마스크 로즈"];
  const triple = inkFor(names),
    reverse = inkFor([...names].reverse());
  assert.deepEqual(triple.a, reverse.a);
  assert.deepEqual(triple.b, reverse.b);
  assert.equal(triple.names.length, 3);
  assert.deepEqual(inkFor(["미등록"]).a, [172, 145, 124]);
});

test("투명 여백에 상관없이 시향지 그림 왼쪽에 병을 둔다", () => {
  for (const width of [0.1, 0.3, 0.8, 1]) {
    const b = placement({ width, height: 0.74, x: 0.1, y: 0.15 }, 1000, 1000);
    assert.equal(b.x + b.w, 300);
    assert.equal(b.y + b.h, 373);
    assert.ok(b.x >= 67 && b.y >= 58);
  }
});
