// node --test tests/likes.test.mjs
// 실제 DB와 로그인 대신 가짜를 넣어 좋아요 저장 규칙만 확인한다.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";

function load(file, imports) {
  const source = readFileSync(new URL("../" + file, import.meta.url), "utf8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
  });
  const result = {};
  new Function("require", "exports", "console", outputText)(
    (key) => {
      assert.ok(Object.hasOwn(imports, key), "Unexpected import: " + key);
      return imports[key];
    },
    result,
    { error() {} },
  );
  return result;
}

const USER = "00000000-0000-4000-8000-000000000007";

function action({ user = { id: USER }, fail } = {}) {
  const calls = [];
  let refreshed = 0;
  const { setLike } = load("lib/actions/likes.ts", {
    "next/cache": { refresh: () => refreshed++ },
    "@/lib/auth": { getCurrentUser: async () => user },
    "@/lib/db": {
      pool: {
        query: async (sql, params) => {
          calls.push({ sql, params });
          if (fail) throw fail;
        },
      },
    },
  });
  return { setLike, calls, refreshed: () => refreshed };
}

test("로그인하지 않으면 저장하지 않고 로그인이 필요하다고 알린다", async () => {
  const { setLike, calls } = action({ user: null });
  const result = await setLike(11, true);
  assert.equal(result.ok, false);
  assert.equal(result.needsLogin, true);
  assert.equal(calls.length, 0);
});

test("로그인한 본인 번호로만 저장하고 지우며, 같은 요청이 두 번 와도 오류가 없다", async () => {
  const { setLike, calls, refreshed } = action();
  assert.deepEqual(await setLike(11, true), { ok: true });
  assert.deepEqual(await setLike(11, false), { ok: true });
  assert.match(calls[0].sql, /^INSERT INTO likes .*ON CONFLICT DO NOTHING$/);
  assert.match(calls[1].sql, /^DELETE FROM likes WHERE user_id = \$1 AND perfume_id = \$2$/);
  for (const { params } of calls) assert.deepEqual(params, [USER, 11]);
  assert.equal(refreshed(), 2);
});

test("잘못된 상품 번호는 DB에 보내지 않는다", async () => {
  const { setLike, calls } = action();
  for (const id of [0, -1, 1.5, NaN, "11", 2_147_483_648]) {
    assert.equal((await setLike(id, true)).ok, false);
  }
  assert.equal(calls.length, 0);
});

test("없는 상품과 저장 실패를 구분해 알리고 화면을 새로 그리지 않는다", async () => {
  const missing = action({ fail: Object.assign(new Error(), { code: "23503" }) });
  assert.equal((await missing.setLike(999, true)).message, "상품을 찾을 수 없습니다.");
  const broken = action({ fail: new Error("연결 끊김") });
  assert.match((await broken.setLike(11, true)).message, /저장하지 못했어요/);
  assert.equal(missing.refreshed() + broken.refreshed(), 0);
});

test("좋아요를 못 읽어도 하트만 비우고 쇼핑 화면은 막지 않는다", async () => {
  const { getLikedIds } = load("lib/likes.ts", {
    "server-only": {},
    "@/lib/auth": {},
    "@/lib/db": { pool: { query: async () => { throw new Error("표 없음"); } } },
  });
  assert.deepEqual(await getLikedIds(USER), []);
});
