// node --test tests/search.test.mjs
// 의존성은 명시적으로만 주입한다. 실제 pg, Next 서버를 로드하지 않는다.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import * as jsx from "react/jsx-runtime";
import ts from "typescript";

function load(file, imports) {
  const source = readFileSync(new URL("../" + file, import.meta.url), "utf8");
  const { outputText } = ts.transpileModule(source, {
    fileName: file,
    compilerOptions: {
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.CommonJS,
      jsx: ts.JsxEmit.ReactJSX,
    },
  });
  const result = {};
  const resolve = (key) => {
    assert.ok(Object.hasOwn(imports, key), "Unexpected import: " + key);
    return imports[key];
  };
  new Function("require", "exports", outputText)(resolve, result);
  return result;
}

async function queryParams(filter) {
  let params;
  const lib = load("lib/perfumes.ts", {
    "server-only": {},
    "next/cache": { cacheLife() {}, cacheTag() {} },
    "@/lib/similarity": { DUPE_PRICE_LIMIT: 70000 },
    "@/lib/db": {
      pool: {
        query: async (_sql, p) => {
          params = p;
          return { rows: [] };
        },
      },
    },
  });
  await lib.getPerfumeList({ families: [], top: [], middle: [], base: [], sort: "latest", page: 1, ...filter });
  return params;
}

test("검색어는 조회 파라미터로 전달된다", async () => {
  assert.equal((await queryParams({ q: "100%_로즈" }))[5], "100%_로즈");
});

test("검색어가 없으면 빈 문자열을 전달한다", async () => {
  assert.equal((await queryParams({}))[5], "");
});

test("고른 향조는 조회 파라미터로 전달된다", async () => {
  assert.deepEqual((await queryParams({ families: ["우디", "그린"] }))[6], ["우디", "그린"]);
});

// 엘리먼트 트리에서 조건에 맞는 props 를 모은다
function findAll(node, match, found = []) {
  if (Array.isArray(node)) node.forEach((n) => findAll(n, match, found));
  else if (node?.props) {
    if (match(node)) found.push(node.props);
    findAll(node.props.children, match, found);
  }
  return found;
}

function renderFilter(keyword) {
  const { default: NoteFilter } = load("components/perfume/NoteFilter.tsx", {
    "react/jsx-runtime": jsx,
    "next/form": { default: "Form" },
    "@/components/ui/Button": { default: "Button", LinkButton: "LinkButton" },
    "./SortSelect": { default: "SortSelect" },
  });
  return NoteFilter({
    notes: { top: [], middle: [], base: [] },
    selected: { top: [], middle: [], base: [], sort: "latest" },
    keyword,
  });
}

const resetHref = (tree) => findAll(tree, (n) => n.type === "LinkButton")[0].href;
const hiddenQ = (tree) => findAll(tree, (n) => n.props.name === "q");

test("검색 화면의 필터는 검색어를 유지한다", () => {
  const tree = renderFilter("로즈 & 머스크");
  assert.equal(tree.props.action, "/search");
  assert.equal(hiddenQ(tree)[0].value, "로즈 & 머스크");
  assert.equal(resetHref(tree), "/search?q=%EB%A1%9C%EC%A6%88+%26+%EB%A8%B8%EC%8A%A4%ED%81%AC");
});

test("목록 화면의 필터는 그대로다", () => {
  const tree = renderFilter(undefined);
  assert.equal(tree.props.action, "/products");
  assert.equal(hiddenQ(tree).length, 0);
  assert.equal(resetHref(tree), "/products");
});

// 메인 목록과 검색 화면이 쓰는 필터. 훅은 첫 렌더 값만 있으면 된다.
const { SCENT_FAMILIES } = load("lib/validators.ts", {});

function renderCatalogFilter(keyword, selected = {}) {
  const { default: CatalogFilter } = load("components/perfume/catalog/CatalogFilter.tsx", {
    react: { useRef: () => ({ current: null }) },
    "react/jsx-runtime": jsx,
    "next/form": { default: "Form" },
    "next/link": { default: "Link" },
    "@/lib/validators": { SCENT_FAMILIES },
    "./Catalog.module.css": { default: {} },
  });
  return CatalogFilter({
    selected: { families: [], top: [], middle: [], base: [], sort: "latest", ...selected },
    keyword,
  });
}
const form = (tree) => findAll(tree, (n) => n.type === "Form")[0];
const hidden = (tree) =>
  findAll(tree, (n) => n.props.type === "hidden").map(({ name, value }) => [name, value]);
// 링크를 "글자 → [경로, 조건들]"로 풀어 본다
const links = (tree) =>
  new Map(
    findAll(tree, (n) => n.type === "Link").map(({ children, href, ...props }) => {
      const url = new URL(href, "http://x");
      const text = Array.isArray(children) ? children[0] : children;
      return [text, { path: url.pathname, query: [...url.searchParams], current: props["aria-current"] }];
    }),
  );

const KIND_LABELS = ["모두", "오리지널", "듀프"];

test("향조 버튼은 전체와 등록된 향조를 모두 보여 준다", () => {
  const all = links(renderCatalogFilter(undefined));
  assert.deepEqual([...all.keys()], [...KIND_LABELS, "전체", ...SCENT_FAMILIES]);
  assert.equal(all.get("전체").current, "true");
  assert.deepEqual(all.get("프레시·머스크"), {
    path: "/products",
    query: [["family", "프레시·머스크"]],
    current: undefined,
  });
});

test("향조를 바꿔도 검색어, 정렬, 노트 조건을 유지한다", () => {
  const tree = renderCatalogFilter("로즈 & 머스크", {
    families: ["우디"],
    base: ["배"],
    sort: "popular",
  });
  const all = links(tree);
  const q = ["q", "로즈 & 머스크"];
  const base = ["base", "배"];
  const sort = ["sort", "popular"];
  assert.equal(all.get("우디").current, "true");
  assert.equal(all.get("우디").path, "/search");
  assert.deepEqual(all.get("그린").query, [q, ["family", "우디"], ["family", "그린"], base, sort]);
  assert.deepEqual(all.get("우디").query, [q, base, sort]);
  assert.deepEqual(all.get("전체").query, [q, base, sort]);
  assert.deepEqual(all.get("배").query, [q, ["family", "우디"], sort]);
});

test("정렬을 바꿔도 검색어, 향조, 노트 조건을 유지한다", () => {
  const search = renderCatalogFilter("로즈", { families: ["우디", "그린"], top: ["배"] });
  assert.equal(form(search).action, "/search");
  assert.deepEqual(hidden(search), [["q", "로즈"], ["family", "우디"], ["family", "그린"], ["top", "배"]]);

  const list = renderCatalogFilter(undefined);
  assert.equal(form(list).action, "/products");
  assert.deepEqual(hidden(list), []);
});

test("고른 브랜드는 조회 파라미터로 전달되고, 없으면 전체를 조회한다", async () => {
  assert.equal((await queryParams({ brand: 7 }))[7], 7);
  assert.equal((await queryParams({}))[7], null);
});

test("브랜드별 목록에서 향조와 정렬을 바꿔도 브랜드를 유지한다", () => {
  const tree = renderCatalogFilter(undefined, { brand: 7, families: ["우디"] });
  const all = links(tree);
  assert.equal(all.get("그린").path, "/products");
  assert.deepEqual(all.get("그린").query, [["brand", "7"], ["family", "우디"], ["family", "그린"]]);
  assert.deepEqual(all.get("전체").query, [["brand", "7"]]);
  assert.deepEqual(hidden(tree), [["brand", "7"], ["family", "우디"]]);
});

test("브랜드 메뉴는 첫소리로 묶어 가나다순으로 보여 준다", () => {
  const { groupBrands } = load("lib/brand-groups.ts", {});
  const names = ["CK", "톰 포드", "딥티크", "까르띠에", "디올", "구찌"];
  const groups = groupBrands(names.map((name, id) => ({ id, name, count: 1 })));
  assert.deepEqual(
    groups.map(({ initial, brands }) => [initial, brands.map(({ name }) => name)]),
    [
      ["ㄱ", ["구찌", "까르띠에"]],
      ["ㄷ", ["디올", "딥티크"]],
      ["ㅌ", ["톰 포드"]],
      ["A–Z·기타", ["CK"]],
    ],
  );
});

test("오리지널/듀프 구분은 듀프 기준 금액과 함께 조회 파라미터로 전달된다", async () => {
  assert.deepEqual((await queryParams({ kind: "dupe" })).slice(8), ["dupe", 70000]);
  assert.deepEqual((await queryParams({ kind: "original" })).slice(8), ["original", 70000]);
  assert.deepEqual((await queryParams({})).slice(8), [null, 70000]);
});

test("오리지널/듀프 구분을 바꿔도 다른 조건을 유지한다", () => {
  const all = links(renderCatalogFilter("로즈", { kind: "dupe", families: ["우디"], base: ["배"], sort: "popular" }));
  const rest = [["family", "우디"], ["base", "배"], ["sort", "popular"]];
  assert.equal(all.get("듀프").current, "true");
  assert.equal(all.get("모두").current, undefined);
  assert.equal(all.get("오리지널").path, "/search");
  assert.deepEqual(all.get("오리지널").query, [["q", "로즈"], ["kind", "original"], ...rest]);
  assert.deepEqual(all.get("모두").query, [["q", "로즈"], ...rest]);
  assert.equal(links(renderCatalogFilter(undefined)).get("모두").current, "true");
});

test("브랜드, 향조, 정렬, 노트를 바꿔도 오리지널/듀프 구분을 유지한다", () => {
  const tree = renderCatalogFilter(undefined, { brand: 7, kind: "original", families: ["우디"], top: ["배"] });
  const all = links(tree);
  const kept = [["brand", "7"], ["kind", "original"]];
  assert.deepEqual(all.get("전체").query, [...kept, ["top", "배"]]);
  assert.deepEqual(all.get("그린").query, [...kept, ["family", "우디"], ["family", "그린"], ["top", "배"]]);
  assert.deepEqual(all.get("배").query, [...kept, ["family", "우디"]]);
  assert.deepEqual(hidden(tree), [...kept, ["family", "우디"], ["top", "배"]]);
});
