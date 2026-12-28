// node --test tests/admin-dashboard.test.mjs
// 의존성은 명시적으로만 주입한다. 실제 pg, Next 서버를 로드하지 않는다.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import * as jsx from "react/jsx-runtime";
import ts from "typescript";
import { dictionary, load as loadShared } from "./perfume-fixtures.mjs";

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

function dashboard({ days = [], brands = [], families = [] }) {
  const query = async (sql) => ({
    rows: sql.includes("generate_series") ? days : sql.includes("brands") ? brands : sql.includes("scent_families") ? families : [{ members: 10 }],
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

const validators = loadShared("../../lib/validators.ts");
const homeFamiliesModule = loadShared("../../lib/home-families.ts", {
  "@/lib/notes": dictionary,
  "@/lib/validators": validators,
  "@/components/perfume/blotter/photo": {},
});

function render(file, props) {
  const Chart = load(file, {
    "react/jsx-runtime": jsx,
    "./ChartState": { default: ChartState },
    "@/lib/validators": validators,
    "@/lib/home-families": homeFamiliesModule,
  }).default;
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

const colorsOf = (names) => {
  const home = homeFamiliesModule.homeFamilies([]);
  return names.map((name) => home.find((family) => family.name === name).color);
};

test("향조 도넛은 조각이 이어져 한 바퀴가 되고, 비율과 메인 페이지의 향조 색을 보여 준다", async () => {
  const { families } = await dashboard({ families: [{ name: "우디", count: 1.5 }, { name: "플로럴", count: 0.5 }] });
  const html = render("components/admin/FamilyChart.tsx", { data: families });
  assert.match(text(html), /우디 75%.*플로럴 25%/);
  // 조각은 향조 순서(플로럴, 우디)로 그리고 앞 조각이 끝난 곳에서 시작한다
  assert.deepEqual([...html.matchAll(/stroke-dashoffset="(-?[\d.]+)"/g)].map((m) => Number(m[1])), [0, -25]);
  assert.deepEqual([...html.matchAll(/stroke="(#\w+)"/g)].map((m) => m[1]), colorsOf(["플로럴", "우디"]));
  assert.match(text(render("components/admin/FamilyChart.tsx", { data: [] })), /표시할 데이터가 없습니다/);
});

test("향조 7개는 모두 메인 페이지와 색이 같고, 미분류만 회색으로 맨 뒤에 그린다", () => {
  const names = [...validators.SCENT_FAMILIES];
  const html = render("components/admin/FamilyChart.tsx", { data: ["미분류", ...names].map((name) => ({ name, count: 1 })) });
  const strokes = [...html.matchAll(/stroke="(#\w+)"/g)].map((m) => m[1]);
  assert.deepEqual(strokes, [...colorsOf(names), "#8a8a8a"]);
  assert.equal(new Set(strokes).size, 8);
});
