// node --test tests/admin-products.test.mjs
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

// 개수 조회에는 counts 를, 목록 조회에는 상품 한 줄을 돌려주는 가짜 DB
async function list(filter, counts) {
  let limitOffset;
  let listSql;
  const { getAdminPerfumes } = load("lib/admin.ts", {
    "server-only": {},
    "@/lib/db": {
      pool: {
        query: async (sql, params) => {
          if (!sql.includes("LIMIT")) return { rows: [counts] };
          limitOffset = params.slice(1);
          listSql = sql;
          return { rows: [{ id: 1, price: "15000" }] };
        },
      },
    },
  });
  return { ...(await getAdminPerfumes(filter)), limitOffset, listSql };
}

const counts = { all: 116, no_stock: 86, sold_out: 0, hidden: 3 };

test("쪽 수는 고른 필터의 개수로 계산한다", async () => {
  assert.equal((await list({ q: "", filter: "all", page: 1 }, counts)).totalPages, 12);
  assert.equal((await list({ q: "", filter: "no_stock", page: 1 }, counts)).totalPages, 9);
});

test("없는 쪽을 열면 마지막 쪽을 보여 준다", async () => {
  const result = await list({ q: "", filter: "all", page: 99 }, counts);
  assert.equal(result.page, 12);
  assert.deepEqual(result.limitOffset, [10, 110]);
});

test("상품이 하나도 없어도 1쪽이다", async () => {
  const result = await list({ q: "", filter: "sold_out", page: 3 }, counts);
  assert.equal(result.page, 1);
  assert.deepEqual(result.limitOffset, [10, 0]);
});

test("DB 가 문자열로 준 가격을 숫자로 바꾼다", async () => {
  const { perfumes } = await list({ q: "", filter: "all", page: 1 }, counts);
  assert.equal(perfumes[0].price, 15000);
});

test("쇼핑몰과 같은 누끼 사진을 보여 줄 수 있게 함께 읽는다", async () => {
  const { listSql } = await list({ q: "", filter: "all", page: 1 }, counts);
  assert.match(listSql, /p\.cutout_image_url/);
});

async function run(action, id, { admin = true, rowCount = 1, dbError } = {}) {
  const sqls = [];
  const writes = [];
  const tags = [];
  const actions = load("lib/actions/admin.ts", {
    "next/cache": { updateTag: (tag) => tags.push(tag) },
    "@/lib/auth": {
      requireAdmin: async () => {
        if (!admin) throw new Error("redirect /admin/403");
      },
    },
    "@/lib/db": {
      pool: {
        query: async (sql, params) => {
          sqls.push(sql);
          writes.push(params);
          if (dbError) throw dbError;
          return { rowCount };
        },
      },
    },
    "@/lib/perfumes": { PERFUMES_TAG: "perfumes" },
  });
  let result, error;
  try {
    result = await actions[action](id);
  } catch (e) {
    error = e;
  }
  return { result, error, sqls, writes, tags };
}
const hide = (id, options) => run("hidePerfume", id, options);
const remove = (id, options) => run("deletePerfume", id, options);

test("숨기면 쇼핑몰 캐시를 새로 고친다", async () => {
  const { result, writes, tags } = await hide(30);
  assert.deepEqual(result, { ok: true });
  assert.deepEqual(writes, [[30]]);
  assert.deepEqual(tags, ["perfumes"]);
});

test("관리자가 아니면 DB 를 건드리지 않는다", async () => {
  const { error, writes } = await hide(30, { admin: false });
  assert.equal(error.message, "redirect /admin/403");
  assert.deepEqual(writes, []);
});

test("올바르지 않은 상품 번호는 DB 로 보내지 않는다", async () => {
  for (const id of [0, -1, 1.5, NaN, "30", 2_147_483_648]) {
    const { result, writes } = await hide(id);
    assert.equal(result.ok, false, String(id));
    assert.deepEqual(writes, [], String(id));
  }
});

test("없는 상품이거나 DB 가 실패하면 실패를 알린다", async () => {
  for (const option of [{ rowCount: 0 }, { dbError: new Error("down") }]) {
    const { result, tags } = await hide(30, option);
    assert.equal(result.ok, false);
    assert.ok(result.message);
    assert.deepEqual(tags, []);
  }
});

test("삭제하면 그 상품만 지우고 쇼핑몰 캐시를 새로 고친다", async () => {
  const { result, sqls, writes, tags } = await remove(30);
  assert.deepEqual(result, { ok: true });
  assert.deepEqual(sqls, ["DELETE FROM perfumes WHERE id = $1"]);
  assert.deepEqual(writes, [[30]]);
  assert.deepEqual(tags, ["perfumes"]);
});

test("주문 내역이 있는 상품은 삭제하지 않고 숨김을 안내한다", async () => {
  const dbError = Object.assign(new Error("foreign key"), { code: "23503" });
  const { result, tags } = await remove(30, { dbError });
  assert.equal(result.ok, false);
  assert.match(result.message, /주문 내역.*숨김/);
  assert.deepEqual(tags, []);
});

test("관리자가 아니거나 번호가 잘못되면 삭제를 DB 로 보내지 않는다", async () => {
  const { error, writes } = await remove(30, { admin: false });
  assert.equal(error.message, "redirect /admin/403");
  assert.deepEqual(writes, []);
  for (const id of [0, -1, 1.5, NaN, "30", 2_147_483_648]) {
    const { result, writes } = await remove(id);
    assert.equal(result.ok, false, String(id));
    assert.deepEqual(writes, [], String(id));
  }
});

test("없는 상품이거나 DB 가 실패하면 삭제 실패를 알린다", async (t) => {
  t.mock.method(console, "error", () => {});
  for (const option of [{ rowCount: 0 }, { dbError: new Error("down") }]) {
    const { result, tags } = await remove(30, option);
    assert.equal(result.ok, false);
    assert.ok(result.message);
    assert.deepEqual(tags, []);
  }
});
