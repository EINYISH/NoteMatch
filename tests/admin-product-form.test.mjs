// node --test tests/admin-product-form.test.mjs
// 의존성은 명시적으로만 주입한다. 실제 pg, Next 서버를 로드하지 않는다.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";

function load(file, imports = {}) {
  const source = readFileSync(new URL("../" + file, import.meta.url), "utf8");
  const { outputText } = ts.transpileModule(source, {
    fileName: file,
    compilerOptions: {
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.CommonJS,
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

const HOSTS = ["www.dior.com"];
const validators = load("lib/validators.ts");

const VALID = {
  name: "디올 어딕트 오 드 퍼퓸",
  brand_id: "2",
  volume_ml: "50",
  longevity: "매우 좋음 (8~10시간)",
  price: "212,000",
  stock: "6",
  status: "ON_SALE",
  top_notes: "만다린 잎, 튀니지산 오렌지 블라썸",
  middle_notes: "자스민 삼박",
  base_notes: "버번 바닐라",
  scent_families: ["구르망", "플로럴"],
  seasons: ["겨울", "가을"],
  suits: " 은은한  향을 찾는 사람 ",
  moods: ["세련된", "우아한", "없는 값"],
  occasions: ["데이트", "출근"],
  image_url: "https://www.dior.com/a.jpg?sw=1800",
};

// null 을 주면 그 칸을 보내지 않는다
function form(changes = {}) {
  const data = new FormData();
  for (const [key, value] of Object.entries({ ...VALID, ...changes })) {
    if (value === null) continue;
    for (const item of [value].flat()) data.append(key, item);
  }
  return data;
}
const parse = (changes) => validators.parseProduct(form(changes), HOSTS);

test("올바른 입력을 DB 에 넣을 모양으로 바꾼다", () => {
  const { ok, value } = parse();
  assert.equal(ok, true);
  assert.equal(value.price, 212000);
  assert.equal(value.brand_id, 2);
  assert.deepEqual(value.top_notes, ["만다린 잎", "튀니지산 오렌지 블라썸"]);
  assert.deepEqual(value.scent_families, ["플로럴", "구르망"]);
  assert.deepEqual(value.seasons, ["가을", "겨울"]);
  assert.equal(value.suits, "은은한 향을 찾는 사람");
  assert.deepEqual(value.moods, ["세련된", "우아한"]);
  assert.deepEqual(value.occasions, ["출근", "데이트"]);
  assert.equal(value.is_recommended, false);
  assert.equal(value.description, null);
});

test("노트는 공백, 빈 칸, 중복을 없앤다", () => {
  assert.deepEqual(validators.splitNotes(" 로즈 ,, 핑크   페퍼,로즈, "), ["로즈", "핑크 페퍼"]);
});

test("잘못된 값은 칸마다 막는다", () => {
  const cases = [
    ["name", "   "],
    ["name", "가".repeat(101)],
    ["price", "-1"],
    ["price", "1.5"],
    ["price", ""],
    ["price", "2147483648"],
    ["volume_ml", "0"],
    ["stock", "-1"],
    ["brand_id", ""],
    ["longevity", "아주 김"],
    ["status", "DELETED"],
    ["suits", "가".repeat(61)],
    ["top_notes", "가".repeat(31)],
    ["image_url", "http://www.dior.com/a.jpg"],
    ["image_url", "https://example.com/a.jpg"],
    ["image_url", "https://www.dior.com@example.com/a.jpg"],
    ["image_url", "a.jpg"],
  ];
  for (const [key, value] of cases) {
    const result = parse({ [key]: value });
    assert.equal(result.ok, false, `${key}: ${value}`);
    assert.deepEqual(Object.keys(result.errors), [key], `${key}: ${value}`);
  }
});

test("미들 노트만 있어도 되지만 셋 다 비면 막는다", () => {
  assert.equal(parse({ top_notes: "", base_notes: "" }).ok, true);
  assert.equal(parse({ top_notes: "", middle_notes: " , ", base_notes: "" }).ok, false);
});

test("새 브랜드를 적으면 고른 브랜드 대신 쓴다", () => {
  const { value } = parse({ brand_id: null, new_brand: " 새  브랜드 " });
  assert.equal(value.brand_id, null);
  assert.equal(value.new_brand, "새 브랜드");
  assert.ok(parse({ brand_id: null, new_brand: " " }).errors.new_brand);
});

// 서버 액션을 가짜 DB 로 실행하고, DB 로 보낸 SQL 을 순서대로 돌려준다
async function run(action, options = {}) {
  const {
    admin = true,
    stock = 6,
    duplicated = false,
    recommended = 0,
    brand,
    failOn,
    changes,
    args = [],
  } = options;
  const log = [];
  const tags = [];
  const query = async (sql, params) => {
    const step = sql.trim().split(/\s+/).slice(0, 3).join(" ");
    log.push({ step, params });
    if (failOn && sql.includes(failOn)) throw new Error("down");
    if (sql.includes("FROM brands")) return { rows: brand ? [{ id: brand }] : [] };
    if (sql.includes("INSERT INTO brands")) return { rows: [{ id: 34 }] };
    if (sql.includes("AS duplicated")) return { rows: [{ duplicated, recommended }] };
    if (sql.includes("FOR UPDATE")) return { rows: stock === null ? [] : [{ stock }] };
    if (sql.includes("INSERT INTO perfumes")) return { rows: [{ id: 117 }] };
    return { rows: [] };
  };
  let released = 0;
  const actions = load("lib/actions/admin-products.ts", {
    "next/cache": { updateTag: (tag) => tags.push(tag) },
    "@/lib/auth": {
      requireAdmin: async () => {
        if (!admin) throw new Error("redirect /admin/403");
      },
    },
    "@/lib/db": { pool: { connect: async () => ({ query, release: () => released++ }) } },
    "@/lib/image-hosts": { IMAGE_HOSTS: HOSTS },
    "@/lib/perfumes": { PERFUMES_TAG: "perfumes" },
    "@/lib/validators": validators,
  });
  let result, error;
  const { error: consoleError } = console;
  console.error = () => {};
  try {
    result = await actions[action](...args, form(changes));
  } catch (e) {
    error = e;
  } finally {
    console.error = consoleError;
  }
  return { result, error, log, tags, released, steps: log.map(({ step }) => step) };
}
const paramsOf = ({ log }, start) => log.find(({ step }) => step.startsWith(start))?.params;

test("등록하면 저장하고 쇼핑몰 캐시를 새로 고친다", async () => {
  const done = await run("createProduct");
  assert.deepEqual(done.result, { ok: true, id: 117 });
  assert.equal(done.steps.at(-1), "COMMIT");
  assert.deepEqual(done.tags, ["perfumes"]);
  assert.equal(done.released, 1);
  assert.equal(paramsOf(done, "INSERT INTO perfumes").length, 18);
});

test("SQL 에 적은 컬럼과 값의 순서가 맞는다", async () => {
  const insert = paramsOf(await run("createProduct"), "INSERT INTO perfumes");
  const update = paramsOf(await run("updateProduct", { args: [30, 6] }), "UPDATE perfumes");
  const guide = ["은은한 향을 찾는 사람", ["세련된", "우아한"], ["출근", "데이트"], 6];
  assert.deepEqual(insert.slice(14), guide);
  assert.deepEqual(update.slice(14), [...guide, 30]);
});

test("DB 에 넣은 분위기와 장소가 모두 선택지에 있다", () => {
  const sql = readFileSync(
    new URL("../supabase/migrations/20261227140000_add_perfume_guide.sql", import.meta.url), "utf8");
  const rows = [...sql.matchAll(/'\{([^}]+)\}', '\{([^}]+)\}'/g)];
  assert.equal(rows.length, 116);
  for (const [, moods, occasions] of rows) {
    for (const v of moods.split(",")) assert.ok(validators.MOODS.includes(v), v);
    for (const v of occasions.split(",")) assert.ok(validators.OCCASIONS.includes(v), v);
  }
});

test("관리자가 아니면 DB 를 건드리지 않는다", async () => {
  for (const [action, args] of [["createProduct", []], ["updateProduct", [30, 6]]]) {
    const { error, log } = await run(action, { admin: false, args });
    assert.equal(error.message, "redirect /admin/403");
    assert.deepEqual(log, []);
  }
});

test("입력이 틀리거나 상품 번호가 이상하면 DB 로 보내지 않는다", async () => {
  const bad = await run("createProduct", { changes: { price: "-1" } });
  assert.ok(bad.result.errors.price);
  assert.deepEqual(bad.log, []);
  for (const id of [0, -1, 1.5, NaN, "30", 2_147_483_648]) {
    const { result, log } = await run("updateProduct", { args: [id, 6] });
    assert.equal(result.ok, false, String(id));
    assert.deepEqual(log, [], String(id));
  }
});

test("재고를 고치지 않으면 그사이 주문으로 줄어든 재고를 지킨다", async () => {
  const done = await run("updateProduct", { args: [30, 6], stock: 4 });
  assert.equal(done.result.ok, true);
  assert.deepEqual(paramsOf(done, "UPDATE perfumes").slice(-2), [4, 30]);
});

test("재고를 고쳤는데 그사이 재고가 바뀌었으면 저장하지 않고 알린다", async () => {
  const done = await run("updateProduct", {
    args: [30, 6],
    stock: 4,
    changes: { stock: "20" },
  });
  assert.equal(done.result.currentStock, 4);
  assert.ok(done.result.errors.stock);
  assert.equal(done.steps.at(-1), "ROLLBACK");
  assert.deepEqual(done.tags, []);
});

test("재고를 고쳤고 그사이 바뀌지 않았으면 새 재고로 저장한다", async () => {
  const done = await run("updateProduct", { args: [30, 6], changes: { stock: "20" } });
  assert.deepEqual(paramsOf(done, "UPDATE perfumes").slice(-2), [20, 30]);
});

test("같은 상품이 있거나, 추천이 4개 찼거나, 상품이 없으면 되돌린다", async () => {
  const cases = [
    [{ duplicated: true }, "name"],
    [{ recommended: 4, changes: { is_recommended: "on" } }, "is_recommended"],
    [{ stock: null }, undefined],
  ];
  for (const [option, field] of cases) {
    const { result, steps, tags } = await run("updateProduct", { args: [30, 6], ...option });
    assert.equal(result.ok, false);
    if (field) assert.ok(result.errors[field], field);
    assert.equal(steps.at(-1), "ROLLBACK");
    assert.deepEqual(tags, []);
  }
});

test("숨긴 상품은 추천 4개에 세지 않는다", async () => {
  const { result } = await run("createProduct", {
    recommended: 4,
    changes: { is_recommended: "on", status: "HIDDEN" },
  });
  assert.equal(result.ok, true);
});

test("새 브랜드는 이미 있으면 그 브랜드를 쓰고, 없으면 추가한다", async () => {
  const changes = { brand_id: null, new_brand: "디올" };
  const existing = await run("createProduct", { changes, brand: 2 });
  assert.equal(paramsOf(existing, "INSERT INTO perfumes")[0], 2);
  assert.equal(paramsOf(existing, "INSERT INTO brands"), undefined);

  const added = await run("createProduct", { changes });
  assert.equal(paramsOf(added, "INSERT INTO perfumes")[0], 34);
});

test("DB 가 실패하면 브랜드까지 되돌리고 실패를 알린다", async () => {
  const done = await run("createProduct", {
    changes: { brand_id: null, new_brand: "새 브랜드" },
    failOn: "INSERT INTO perfumes",
  });
  assert.equal(done.result.ok, false);
  assert.ok(done.result.message);
  assert.equal(done.steps.at(-1), "ROLLBACK");
  assert.equal(done.released, 1);
  assert.deepEqual(done.tags, []);
});
