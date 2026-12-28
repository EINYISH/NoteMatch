// node --test tests/dupes.test.mjs
// 듀프 목록과 비교 화면을 HTML로 그려 확인한다. DB와 Next 서버는 로드하지 않는다.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import * as jsx from "react/jsx-runtime";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";
import { dictionary, load as loadLib, profile } from "./perfume-fixtures.mjs";

const baseNotes = JSON.parse(
  readFileSync(new URL("../lib/notes/base-notes.json", import.meta.url), "utf8"),
);
const similarity = loadLib("../../lib/similarity.ts", {
  "@/lib/notes": dictionary,
  "@/lib/notes/base-notes.json": { default: baseNotes },
});
const { notePalette } = loadLib("blotter/notePalette.ts", {
  "../visual/types": loadLib("visual/types.ts"),
  "./mapping": loadLib("blotter/mapping.ts", { "../visual/profile": profile }),
});
const styles = new Proxy({}, { get: (_, key) => String(key) });
const imports = {
  "react/jsx-runtime": jsx,
  "next/link": { default: ({ href, children, "aria-current": current }) =>
    jsx.jsx("a", { href, "aria-current": current, children }) },
  "@/components/perfume/catalog/CatalogGrid": { PerfumeTile: () => null },
  "@/components/perfume/catalog/Catalog.module.css": { default: styles },
  "next/form": { default: ({ action, children }) => jsx.jsx("form", { action, children }) },
  react: { useRef: () => ({ current: null }) },
  "@/lib/validators": loadLib("../../lib/validators.ts"),
  "@/components/ui/EmptyState": { default: ({ title, action }) =>
    jsx.jsxs("div", { children: [title, jsx.jsx("a", { href: action.href, children: action.label })] }) },
  "next/navigation": { usePathname: () => "/" },
  "./Header.module.css": { default: styles },
  "./Dupe.module.css": { default: styles },
  "@/lib/similarity": similarity,
  "@/components/perfume/blotter/notePalette": { notePalette },
};

function loadAll(file) {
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
  return result;
}
const load = (file) => loadAll(file).default;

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

test("비교표는 향수마다 노트가 있는 단계의 색만 탑, 미들, 베이스 순서로 잇는다", () => {
  const CompareTable = load("components/dupe/CompareTable.tsx");
  const flows = (a, b) => {
    const html = renderToStaticMarkup(jsx.jsx(CompareTable, { origin: a, dupe: b }));
    return [...html.matchAll(/<div class="flow">(.*?)<\/div>/g)].map(([, flow]) => ({
      background: flow.match(/style="background:(.*?)"/)[1],
      labels: text(flow).trim(),
    }));
  };
  const tones = (p) =>
    notePalette({ top: p.top_notes, middle: p.middle_notes, base: p.base_notes }).tones;
  const full = { ...origin, base_notes: ["머스크"] };
  const single = { ...dupe, top_notes: [], middle_notes: ["자스민", "로즈"], base_notes: [] };

  const [three, one] = flows(full, single);
  const at = tones(full).map((tone) => three.background.indexOf(tone));
  assert.ok(at[0] > 0 && at[0] < at[1] && at[1] < at[2], three.background);
  assert.equal(three.labels, "탑 미들 베이스");
  // 한 단계뿐이면 그라데이션 없이 한 가지 색
  assert.equal(one.background, tones(single)[1]);
  assert.equal(one.labels, "미들");

  // 빈 단계는 건너뛰고, 노트가 없으면 띠를 그리지 않는다
  const [two, ...rest] = flows(origin, { ...single, middle_notes: [] });
  assert.equal(two.labels, "탑 미들");
  assert.ok(!two.background.includes(tones(origin)[2]));
  assert.equal(rest.length, 0);
});

test("듀프 찾기 메뉴는 향수 목록과 다른 화면으로 가고, 듀프 화면에서만 밑줄이 생긴다", () => {
  const { NavList } = loadAll("components/layout/NavLinks.tsx");
  const nav = (pathname) => renderToStaticMarkup(jsx.jsx(NavList, { pathname }));
  assert.match(nav("/"), /href="\/products"[^>]*>향수 목록/);
  assert.match(nav("/"), /href="\/dupes"[^>]*>듀프 찾기/);
  const current = (pathname) => nav(pathname).match(/aria-current="page"[^>]*>(.*?)</)?.[1];
  assert.equal(current("/"), undefined);
  assert.equal(current("/products/1"), "향수 목록");
  for (const path of ["/dupes", "/products/1/dupes", "/products/1/dupes/2"]) {
    assert.equal(current(path), "듀프 찾기", path);
  }
  for (const path of ["/quiz", "/quiz/result"]) assert.equal(current(path), "취향 테스트", path);
  assert.equal(current("/exhibition"), "기획전");
});

imports["./OriginFilter"] = loadAll("components/dupe/OriginFilter.tsx");
const NO_FILTER = { families: [], brand: undefined, sort: "score" };
const notes = (top, middle, base) => ({ top_notes: [top], middle_notes: [middle], base_notes: [base] });
const pool = [
  { ...origin, ...notes("레몬", "자스민", "바닐라"), id: 1, name: "조금 비슷", scent_families: ["우디"], price: 90000 },
  { ...origin, ...notes("레몬", "로즈", "바닐라"), id: 2, name: "똑같음", brand_name: "다", price: 200000 },
  { ...origin, ...notes("사과", "아이리스", "시더우드"), id: 3, name: "듀프 없음", brand_name: "라", scent_families: ["그린"] },
  { ...dupe, ...notes("레몬", "로즈", "바닐라"), id: 4, name: "듀프 향수" },
];
const renderOrigins = (filter) => renderToStaticMarkup(
  jsx.jsx(load("components/dupe/OriginList.tsx"), { all: pool, filter: { ...NO_FILTER, ...filter } }),
);
const cards = (html) => [...html.matchAll(/href="\/products\/(\d+)\/dupes"/g)].map((m) => Number(m[1]));

test("기준 향수 목록은 듀프가 있는 오리지널만 가장 비슷한 순으로 보여 주고 그 향수의 듀프로 연결한다", () => {
  const html = renderOrigins();
  assert.deepEqual(cards(html), [2, 1]);
  assert.match(text(html), /똑같음.*듀프 1개 · 유사도 최고 100%/);
});

test("기준 향수 목록을 향조와 브랜드로 좁히고 가격순으로 바꾼다", () => {
  assert.deepEqual(cards(renderOrigins({ families: ["우디"] })), [1]);
  assert.deepEqual(cards(renderOrigins({ families: ["우디", "플로럴"] })), [2, 1]);
  assert.deepEqual(cards(renderOrigins({ brand: "다" })), [2]);
  assert.deepEqual(cards(renderOrigins({ sort: "price_asc" })), [1, 2]);
  assert.deepEqual(cards(renderOrigins({ sort: "price_desc" })), [2, 1]);
});

test("필터에는 고를 수 있는 향조와 브랜드만 나오고, 향조를 바꿔도 다른 조건이 유지된다", () => {
  const html = renderOrigins({ families: ["우디"], brand: "가", sort: "price_asc" });
  // 듀프가 없는 향수의 브랜드와 향조는 빠진다
  assert.deepEqual([...html.matchAll(/<option value="([^"]*)"/g)].map((m) => m[1]),
    ["", "가", "다", "score", "price_asc", "price_desc"]);
  assert.doesNotMatch(html, />그린</);
  const link = (label) => {
    const [, href] = html.match(new RegExp(`href="([^"]*)"[^>]*>${label}<`));
    return Object.fromEntries([...new URLSearchParams(href.replaceAll("&amp;", "&").split("?")[1])].map(([k, v]) => [k, v]));
  };
  assert.deepEqual(link("전체"), { brand: "가", sort: "price_asc" });
  assert.deepEqual(link("플로럴"), { family: "플로럴", brand: "가", sort: "price_asc" });
});

test("조건에 맞는 향수가 없으면 알리고 조건을 모두 풀 수 있다", () => {
  const html = renderOrigins({ families: ["우디"], brand: "다" });
  assert.deepEqual(cards(html), []);
  assert.match(html, /조건에 맞는 향수가 없어요<a href="\/dupes">/);
});
