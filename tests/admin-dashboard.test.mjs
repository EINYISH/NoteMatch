// node --test tests/admin-dashboard.test.mjs
// 의존성은 명시적으로만 주입한다. 실제 pg, Next 서버를 로드하지 않는다.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import * as jsx from "react/jsx-runtime";
import ts from "typescript";

function load(file, imports) {
  const { outputText } = ts.transpileModule(
    readFileSync(new URL("../" + file, import.meta.url), "utf8"),
    {
      fileName: file,
      compilerOptions: {
        target: ts.ScriptTarget.ES2022,
        module: ts.ModuleKind.CommonJS,
        jsx: ts.JsxEmit.ReactJSX,
      },
    },
  );
  const result = {};
  const resolve = (key) => {
    assert.ok(Object.hasOwn(imports, key), "Unexpected import: " + key);
    return imports[key];
  };
  new Function("require", "exports", outputText)(resolve, result);
  return result;
}

function dashboard({ days = [], brands = [] }) {
  const query = async (sql) => ({
    rows: sql.includes("generate_series") ? days : sql.includes("brands") ? brands : [{ members: 10 }],
  });
  return load("lib/admin.ts", { "server-only": {}, "@/lib/db": { pool: { query } } }).getAdminDashboard();
}

test("판매 브랜드는 상위 5개만 두고 나머지는 기타로 합친다", async () => {
  const brands = [9, 8, 7, 6, 5, 2, 1].map((count, i) => ({ name: `브랜드${i + 1}`, count }));
  const result = await dashboard({ brands });
  assert.deepEqual(result.brands, [...brands.slice(0, 5), { name: "기타", count: 3 }]);
});

test("판매 브랜드가 5개 이하면 기타를 만들지 않는다", async () => {
  const brands = [{ name: "디올", count: 5 }];
  assert.deepEqual((await dashboard({ brands })).brands, brands);
});

const ChartState = load("components/admin/ChartState.tsx", { "react/jsx-runtime": jsx }).default;
const text = (html) => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();

function render(file, props) {
  const Chart = load(file, { "react/jsx-runtime": jsx, "./ChartState": { default: ChartState } }).default;
  return renderToStaticMarkup(jsx.jsx(Chart, props));
}

test("일별 차트는 가장 큰 날을 가득 채우고 나머지는 비율대로 그린다", () => {
  const html = render("components/admin/DailySalesChart.tsx", {
    data: [
      { day: "2026.12.21", orders: 1, sales: 0 },
      { day: "2026.12.22", orders: 2, sales: 1086000 },
    ],
  });
  assert.deepEqual([...html.matchAll(/height:([\d.]+%)/g)].map((m) => m[1]), ["50%", "100%", "0%", "100%"]);
  assert.match(text(html), /109만/);
});

test("최근 7일에 주문이 없으면 빈 상태를 보여 준다", () => {
  const html = render("components/admin/DailySalesChart.tsx", { data: [{ day: "2026.12.22", orders: 0, sales: 0 }] });
  assert.match(text(html), /표시할 데이터가 없습니다/);
});

test("브랜드 차트는 전체 판매 수량에 대한 비율을 보여 준다", () => {
  const html = render("components/admin/CategotyChart.tsx", {
    data: [
      { name: "디올", count: 3 },
      { name: "샤넬", count: 1 },
    ],
  });
  assert.match(text(html), /디올 3개 · 75%.*샤넬 1개 · 25%/);
  assert.match(text(render("components/admin/CategotyChart.tsx", { data: [] })), /표시할 데이터가 없습니다/);
});
