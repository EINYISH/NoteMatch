// node --test tests/admin-members.test.mjs
// 의존성은 명시적으로만 주입한다. 실제 pg, Next 서버를 로드하지 않는다.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";

function loadAdmin(query) {
  const imports = { "server-only": {}, "@/lib/db": { pool: { query } } };
  const { outputText } = ts.transpileModule(
    readFileSync(new URL("../lib/admin.ts", import.meta.url), "utf8"),
    { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS } },
  );
  const lib = {};
  new Function("require", "exports", outputText)((key) => imports[key], lib);
  return lib;
}

// 개수 조회에는 total 을, 목록 조회에는 빈 목록을 돌려주는 가짜 DB
async function members(filter, total) {
  const calls = [];
  const { getAdminMembers } = loadAdmin(async (sql, params) => {
    calls.push(params);
    return { rows: sql.includes("LIMIT") ? [] : [{ total }] };
  });
  return { ...(await getAdminMembers(filter)), calls };
}

test("회원을 10명씩 나눠 보여 준다", async () => {
  const result = await members({ q: "", page: 2 }, 21);
  assert.equal(result.total, 21);
  assert.equal(result.totalPages, 3);
  assert.deepEqual(result.calls[1], ["", 10, 10]);
});

test("없는 쪽을 열면 마지막 쪽을 보여 준다", async () => {
  const result = await members({ q: "", page: 99 }, 21);
  assert.equal(result.page, 3);
  assert.deepEqual(result.calls[1], ["", 10, 20]);
});

test("찾는 회원이 없으면 1쪽이다", async () => {
  const result = await members({ q: "없음", page: 3 }, 0);
  assert.equal(result.page, 1);
  assert.deepEqual(result.calls, [["없음"], ["없음", 10, 0]]);
});

const ID = "00000000-0000-4000-8000-000000000001";

test("회원 정보와 그 회원의 주문을 함께 돌려준다", async () => {
  const { getAdminMember } = loadAdmin(async (sql, params) => {
    assert.deepEqual(params, [ID]);
    return { rows: sql.includes("FROM orders") ? [{ id: 7 }] : [{ id: ID, name: "가짜회원" }] };
  });
  assert.deepEqual(await getAdminMember(ID), { id: ID, name: "가짜회원", orders: [{ id: 7 }] });
});

test("없는 회원이면 null 을 돌려준다", async () => {
  const { getAdminMember } = loadAdmin(async () => ({ rows: [] }));
  assert.equal(await getAdminMember(ID), null);
});

test("회원 번호 형식이 아니면 DB 로 보내지 않는다", async () => {
  const { getAdminMember } = loadAdmin(async () => assert.fail("DB 를 불렀다"));
  for (const id of ["", "1", "abc", `${ID}x`, `${ID}\n`]) {
    assert.equal(await getAdminMember(id), null, JSON.stringify(id));
  }
});
