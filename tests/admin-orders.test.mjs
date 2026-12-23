// node --test tests/admin-orders.test.mjs
// 의존성은 명시적으로만 주입한다. 실제 pg, Next 서버를 로드하지 않는다.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";

const counts = { ALL: 21, PAID: 12, SHIPPING: 9, DELIVERED: 0, CANCELLED: 0 };

// 개수 조회에는 counts 를, 목록 조회에는 빈 목록을 돌려주는 가짜 DB
async function orders(filter) {
  let listParams;
  const imports = {
    "server-only": {},
    "@/lib/db": {
      pool: {
        query: async (sql, params) => {
          if (!sql.includes("LIMIT")) return { rows: [counts] };
          listParams = params;
          return { rows: [] };
        },
      },
    },
  };
  const { outputText } = ts.transpileModule(
    readFileSync(new URL("../lib/admin.ts", import.meta.url), "utf8"),
    { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS } },
  );
  const lib = {};
  new Function("require", "exports", outputText)((key) => imports[key], lib);
  return { ...(await lib.getAdminOrders(filter)), listParams };
}

test("전체 주문을 10건씩 나눠 보여 준다", async () => {
  const result = await orders({ status: "ALL", page: 2 });
  assert.equal(result.totalPages, 3);
  assert.deepEqual(result.listParams, ["ALL", 10, 10]);
});

test("쪽 수는 고른 상태의 주문 수로 계산하고, 없는 쪽이면 마지막 쪽을 보여 준다", async () => {
  const result = await orders({ status: "PAID", page: 99 });
  assert.equal(result.totalPages, 2);
  assert.equal(result.page, 2);
  assert.deepEqual(result.listParams, ["PAID", 10, 10]);
});

test("해당 상태의 주문이 없으면 1쪽이다", async () => {
  const result = await orders({ status: "CANCELLED", page: 3 });
  assert.equal(result.page, 1);
  assert.deepEqual(result.listParams, ["CANCELLED", 10, 0]);
});
