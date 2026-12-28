import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { catalog, dictionary, load, profile } from "./perfume-fixtures.mjs";

const types = load("visual/types.ts");
const mapping = load("blotter/mapping.ts", { "../visual/profile": profile });
const palette = load("blotter/notePalette.ts", { "./mapping": mapping, "../visual/types": types });
const { recipe, inkFor, placement } = mapping;
const { blotterPhoto } = load("blotter/photo.ts");

test("사전의 계층, 대표명, 별칭, 색상과 관련 노트 참조가 일관된다", () => {
  const groups = new Set();
  const ids = new Set();
  for (const section of catalog.sections) {
    for (const group of section.groups) {
      assert.ok(!groups.has(group.id) && group.basis && group.notes.length);
      assert.ok(["variants", "browse"].includes(group.kind));
      groups.add(group.id);
      for (const note of group.notes) {
        assert.ok(!ids.has(note.id));
        ids.add(note.id);
        assert.match(note.color, /^#[\dA-F]{6}$/);
        const rgb = note.color.slice(1).match(/../g).map((hex) => parseInt(hex, 16));
        for (const name of [note.name, ...(note.aliases ?? [])]) {
          const entry = dictionary.resolveNote(name);
          assert.equal(entry.id, note.id);
          assert.equal(entry.groupId, group.id);
          assert.equal(entry.sectionId, section.id);
          assert.deepEqual(inkFor([name]).a, rgb);
          assert.deepEqual(profile.layerFor([name]).rgb, rgb);
          assert.ok(note.grain >= 0 && note.grain <= 1);
          assert.equal(inkFor([name]).rough, note.grain);
        }
      }
    }
  }
  for (const link of catalog.related) {
    assert.ok(link.length > 1 && new Set(link).size === link.length);
    assert.ok(link.every((id) => ids.has(id)));
  }
});

test("별칭은 한 번만 섞고 세부 표기와 부위는 보존한다", () => {
  const { resolveNote, noteSearchTerms } = dictionary;
  assert.deepEqual(inkFor(["배", "페어", " PEAR "]), inkFor(["배"]));
  assert.notEqual(resolveNote("킹윌리엄페어").id, resolveNote("윌리엄 페어").id);
  assert.ok(noteSearchTerms("킹 윌리엄 페어").includes("배"));
  assert.ok(noteSearchTerms("윌리엄페어").includes("페어"));
  assert.notEqual(resolveNote("무화과").groupId, resolveNote("무화과 잎").groupId);
  assert.notEqual(resolveNote("바닐라").groupId, resolveNote("코코넛").groupId);
  assert.equal(resolveNote("미등록 배"), undefined);
  assert.equal(inkFor([]), null);
  assert.deepEqual(inkFor(["미등록"]).a, [172, 145, 124]);
  assert.deepEqual(inkFor(["킹 윌리엄 페어"]).a, [224, 189, 88]);
  assert.notDeepEqual(inkFor(["킹 윌리엄 페어"]).a, inkFor(["배"]).a);
});

test("전체 시안에서 DB ID, 빈 단계, 원료 목록과 노트 색을 상품별로 유지한다", () => {
  const preview = "../../app/preview/blotter/design/";
  const { catalogHtml } = load(preview + "catalogHtml.ts", {
    "server-only": {},
    "@/components/perfume/visual/types": types,
    "@/lib/notes": dictionary,
    "@/components/perfume/blotter/notePalette": palette,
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
  const pear = { ...row, top: ["킹 윌리엄 페어"] };
  const sample = catalogHtml(source, [pear]);
  const [result] = JSON.parse(sample.match(/const \{makers,families,items,photos\}=(.+);/)[1]).items;
  assert.ok(result.searchTerms.includes("배"));
  assert.ok(!result.notes.includes("배"));
  assert.equal(result.labels[0], "킹 윌리엄 페어");
  assert.deepEqual(result.tones.slice(0, 3), palette.notePalette(pear).tones);
  assert.match(result.tones[0], /rgb\(224 189 88\)/);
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
    [["구르망", "우디"], "방울", "나뭇결", 2.05],
    [["그린", "우디"], "잎", "나뭇결", 1.625],
    [["플로럴", "프루티"], "열매", "꽃맥", 1.475],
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
    assert.deepEqual(recipe([" " + a + " ", "신규 향조"]), single);
    assert.ok(single.inside && single.outer !== "번짐");
    assert.ok(profile.familyProfiles.get(a).motion.every((n) => n >= 0 && n <= 100));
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
  assert.deepEqual(tonka.a, [100, 59, 50]);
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

test("미등록 노트, 등록된 별칭과 빈 단계가 다른 단계의 원료색과 질감을 바꾸지 않는다", () => {
  const mixed = inkFor(["페어", "미등록", "배"]);
  assert.deepEqual(mixed.names, ["배", "미등록"]);
  assert.deepEqual(mixed.a, inkFor(["배"]).a);
  assert.deepEqual(mixed.b, mixed.a);
  assert.equal(mixed.rough, 0.12);
  assert.equal(palette.notePalette({ top: [], middle: [" "], base: [] }), null);
  const single = { top: [], middle: ["페어"], base: [] };
  const tones = palette.notePalette(single).tones;
  assert.ok(tones.every((value) => value.includes("rgb(196 216 134)")));
  assert.deepEqual(tones, palette.notePalette({ ...single, middle: ["배", "Pear"] }).tones);
});

test("배경은 DB 향조로 선택하고 중복, 순서, 미등록 표기에 영향을 받지 않는다", () => {
  const { shadowPair, familyProfiles } = profile;
  const pairs = new Set();
  for (const [name, { shadow }] of familyProfiles) {
    assert.deepEqual(shadowPair([name]), { main: shadow, side: shadow });
    pairs.add(shadow);
    for (const second of familyProfiles.keys()) {
      assert.deepEqual(shadowPair([name, second]), shadowPair([second, name, name, "미등록"]));
    }
  }
  assert.equal(pairs.size, 7);
  assert.equal(shadowPair(["미등록"]), null);
  assert.equal(shadowPair([]), null);
  assert.deepEqual(shadowPair(["프루티", "플로럴"]), { main: "blossom", side: "berries" });
  assert.deepEqual(shadowPair([" 그린 ", "우디"]), { main: "fern", side: "cedar" });
  assert.deepEqual(shadowPair(["구르망", "우디"]), { main: "vanilla", side: "cedar" });
});
