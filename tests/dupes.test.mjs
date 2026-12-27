// node --test tests/dupes.test.mjs
// 듀프 목록과 비교 화면을 HTML로 그려 확인한다. DB와 Next 서버는 로드하지 않는다.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import * as jsx from "react/jsx-runtime";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";
import { dictionary, load as loadLib } from "./perfume-fixtures.mjs";

const baseNotes = JSON.parse(
  readFileSync(new URL("../lib/notes/base-notes.json", import.meta.url), "utf8"),
);
const similarity = loadLib("../../lib/similarity.ts", {
  "@/lib/notes": dictionary,
  "@/lib/notes/base-notes.json": { default: baseNotes },
});
const styles = new Proxy({}, { get: (_, key) => String(key) });
const imports = {
  "react/jsx-runtime": jsx,
  "next/link": { default: ({ href, children }) => jsx.jsx("a", { href, children }) },
  "@/components/perfume/catalog/CatalogGrid": { PerfumeTile: () => null },
  "@/components/perfume/catalog/Catalog.module.css": { default: styles },
  "./Dupe.module.css": { default: styles },
  "@/lib/similarity": similarity,
};

function load(file) {
  const source = readFileSync(new URL("../" + file, import.meta.url), "utf8");
  const { outputText } = ts.transpileModule(source, {
    fileName: file,
    compilerOptions: {
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.CommonJS,
      jsx: ts.JsxEmit.ReactJSX,
      esModuleInterop: true,
    },
  });
  const result = {};
  new Function("require", "exports", outputText)((key) => {
    assert.ok(Object.hasOwn(imports, key), "Unexpected import: " + key);
    return { __esModule: true, ...imports[key] };
  }, result);
  return result.default;
}

const text = (html) => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
const origin = {
  id: 1, name: "원본", brand_name: "가", price: 100000, volume_ml: 50, status: "ON_SALE",
  image_url: null, cutout_image_url: null, scent_families: ["플로럴"],
  top_notes: ["블랙 체리"], middle_notes: ["로즈"], base_notes: [],
};
const dupe = {
  ...origin, id: 2, name: "듀프", brand_name: "나", price: 30000, volume_ml: 30,
  top_notes: ["사워 체리"], middle_notes: ["자스민"],
};

test("듀프 카드는 비교 화면으로 연결되고 유사도, 겹치는 노트, 용량을 맞춘 가격 차이를 보여 준다", () => {
  const DupeList = load("components/dupe/DupeList.tsx");
  const html = renderToStaticMarkup(
    jsx.jsx(DupeList, { origin, dupes: [{ perfume: dupe, score: 44.04 }] }),
  );
  assert.match(html, /href="\/products\/1\/dupes\/2"/);
  assert.match(text(html), /유사도 44 ?%/);
  assert.match(text(html), /사워 체리/);
  assert.doesNotMatch(text(html), /자스민/);
  assert.match(text(html), /10ml당 10,000원/);
  assert.match(text(html), /50% 저렴/);
});

test("비교표는 겹치는 노트만 표시하고 빈 단계와 용량당 가격을 알려 준다", () => {
  const CompareTable = load("components/dupe/CompareTable.tsx");
  const html = renderToStaticMarkup(jsx.jsx(CompareTable, { origin, dupe }));
  const marked = [...html.matchAll(/<li class="shared">(.*?)<\/li>/g)].map((m) => text(m[1]).trim());
  assert.deepEqual(marked, ["블랙 체리 (겹침)", "사워 체리 (겹침)"]);
  assert.match(text(html), /등록된 노트가 없어요/);
  assert.match(text(html), /20,000원.*10,000원/);
  assert.match(html, /href="\/products\/2"/);
});
