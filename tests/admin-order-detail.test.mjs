// node --test tests/admin-order-detail.test.mjs
// 의존성은 명시적으로만 주입한다. 실제 pg, Next 서버를 로드하지 않는다.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";

function load(file, imports) {
  const { outputText } = ts.transpileModule(
    readFileSync(new URL("../" + file, import.meta.url), "utf8"),
    { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS } },
  );
  const result = {};
  const resolve = (key) => {
    assert.ok(Object.hasOwn(imports, key), "Unexpected import: " + key);
    return imports[key];
  };
  new Function("require", "exports", outputText)(resolve, result);
  return result;
}

function detail(order, items) {
  return load("lib/admin.ts", {
    "server-only": {},
    "@/lib/db": {
      pool: {
        query: async (sql) => ({ rows: sql.includes("FROM order_items") ? items : order ? [order] : [] }),
      },
    },
  }).getAdminOrder;
}

test("상품 합계와 배송비를 주문 당시 금액으로 계산한다", async () => {
  const items = [
    { id: 1, unit_price: 50000, quantity: 2 },
    { id: 2, unit_price: 15000, quantity: 1 },
  ];
  const order = await detail({ id: 7, total_price: 118000 }, items)(7);
  assert.equal(order.subtotal, 115000);
  assert.equal(order.shipping, 3000);
  assert.deepEqual(order.items, items);
});

test("없는 주문이나 올바르지 않은 번호는 null 이다", async () => {
  assert.equal(await detail(null, [])(7), null);
  for (const id of [0, -1, 1.5, NaN, 2_147_483_648]) {
    assert.equal(await detail({ id: 7, total_price: 0 }, [])(id), null, String(id));
  }
});

// 상태를 바꾸는 동안 DB 에서 일어난 일을 순서대로 적는다
async function change(next, { current = "PAID", id = 7, admin = true, failOn } = {}) {
  const log = [];
  const client = {
    query: async (sql) => {
      const step =
        /^(BEGIN|COMMIT|ROLLBACK)/.exec(sql)?.[0] ??
        (sql.includes("FOR UPDATE") ? "잠금" : sql.includes("UPDATE perfumes") ? "재고 복구" : "상태 저장");
      log.push(step);
      if (step === failOn) throw new Error("down");
      return { rows: step === "잠금" && current ? [{ status: current }] : [], rowCount: 1 };
    },
    release: () => log.push("반납"),
  };
  const { updateOrderStatus } = load("lib/actions/admin.ts", {
    "next/cache": { updateTag: (tag) => log.push("캐시 " + tag), revalidatePath: () => log.push("화면 갱신") },
    "@/lib/auth": {
      requireAdmin: async () => {
        if (!admin) throw new Error("redirect /admin/403");
      },
    },
    "@/lib/db": { pool: { connect: async () => client } },
    "@/lib/perfumes": { PERFUMES_TAG: "perfumes" },
  });
  let result, error;
  try {
    result = await updateOrderStatus(id, next);
  } catch (e) {
    error = e;
  }
  return { result, error, log };
}

test("취소하면 재고를 되돌리고 쇼핑몰 캐시를 새로 고친다", async () => {
  for (const current of ["PAID", "SHIPPING", "DELIVERED"]) {
    const { result, log } = await change("CANCELLED", { current });
    assert.deepEqual(result, { ok: true });
    assert.deepEqual(log, ["BEGIN", "잠금", "상태 저장", "재고 복구", "COMMIT", "반납", "캐시 perfumes"]);
  }
});

test("이미 취소된 주문은 바꾸지 않아 재고가 두 번 늘지 않는다", async () => {
  for (const next of ["CANCELLED", "PAID"]) {
    const { result, log } = await change(next, { current: "CANCELLED" });
    assert.equal(result.ok, false);
    assert.deepEqual(log, ["BEGIN", "잠금", "ROLLBACK", "반납"]);
  }
});

test("취소가 아닌 변경은 재고를 건드리지 않는다", async () => {
  const { result, log } = await change("SHIPPING");
  assert.deepEqual(result, { ok: true });
  assert.deepEqual(log, ["BEGIN", "잠금", "상태 저장", "COMMIT", "반납", "화면 갱신"]);
});

test("재고를 되돌리지 못하면 취소도 저장하지 않는다", async () => {
  const { result, log } = await change("CANCELLED", { failOn: "재고 복구" });
  assert.equal(result.ok, false);
  assert.deepEqual(log.slice(-2), ["ROLLBACK", "반납"]);
  assert.ok(!log.includes("COMMIT"));
});

test("없는 주문이면 실패를 알린다", async () => {
  const { result, log } = await change("SHIPPING", { current: null });
  assert.equal(result.ok, false);
  assert.ok(!log.includes("상태 저장"));
});

test("관리자가 아니거나 값이 올바르지 않으면 DB 에 연결하지 않는다", async () => {
  const blocked = await change("SHIPPING", { admin: false });
  assert.equal(blocked.error.message, "redirect /admin/403");
  assert.deepEqual(blocked.log, []);
  for (const [next, id] of [["REFUND", 7], ["toString", 7], [undefined, 7], ["PAID", 0], ["PAID", "7"]]) {
    const { result, log } = await change(next, { id });
    assert.equal(result.ok, false);
    assert.deepEqual(log, []);
  }
});
