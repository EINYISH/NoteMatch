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
    "@/lib/db": {
      pool: {
        query: async (_sql, p) => {
          params = p;
          return { rows: [] };
        },
      },
    },
  });
  await lib.getPerfumeList({ top: [], middle: [], base: [], sort: "latest", page: 1, ...filter });
  return params;
}

test("검색어는 조회 파라미터로 전달된다", async () => {
  assert.equal((await queryParams({ q: "100%_로즈" }))[5], "100%_로즈");
});

test("검색어가 없으면 빈 문자열을 전달한다", async () => {
  assert.equal((await queryParams({}))[5], "");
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
function renderCatalogFilter(keyword, selected = {}) {
  const { default: CatalogFilter } = load("components/perfume/catalog/CatalogFilter.tsx", {
    react: { useRef: () => ({ current: null }) },
    "react/jsx-runtime": jsx,
    "next/form": { default: "Form" },
    "next/link": { default: "Link" },
    "./Catalog.module.css": { default: {} },
  });
  return CatalogFilter({
    notes: { top: [], middle: [], base: [] },
    selected: { top: [], middle: [], base: [], sort: "latest", ...selected },
    keyword,
  });
}
const links = (tree) => findAll(tree, (n) => n.type === "Link").map((props) => props.href);
const action = (tree) => findAll(tree, (n) => n.type === "Form")[0].action;

test("새 필터는 검색 화면에서 초기화하거나 노트를 빼도 검색어를 유지한다", () => {
  const tree = renderCatalogFilter("로즈 & 머스크", { top: ["배"], base: ["배"], sort: "popular" });
  const q = "q=%EB%A1%9C%EC%A6%88+%26+%EB%A8%B8%EC%8A%A4%ED%81%AC";
  assert.equal(action(tree), "/search");
  assert.equal(hiddenQ(tree)[0].value, "로즈 & 머스크");
  assert.deepEqual(links(tree), [
    `/search?${q}`,
    `/search?${q}&base=%EB%B0%B0&sort=popular`,
    `/search?${q}&top=%EB%B0%B0&sort=popular`,
  ]);
});

test("새 필터는 목록 화면에서 검색어 없이 동작한다", () => {
  const tree = renderCatalogFilter(undefined, { middle: ["장미"] });
  assert.equal(action(tree), "/products");
  assert.equal(hiddenQ(tree).length, 0);
  assert.deepEqual(links(tree), ["/products", "/products"]);
});
