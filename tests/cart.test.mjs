// node --test tests/cart.test.mjs (Node 26)
// 의존성은 명시적으로만 주입한다. 실제 pg, 세션, Next 서버를 로드하지 않는다.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";
import * as jsx from "react/jsx-runtime";
import ts from "typescript";

function load(file, imports = {}, browser) {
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
  new Function("require", "exports", "window", outputText)(resolve, result, browser);
  return result;
}

const math = load("lib/cart-totals.ts");

// 회원 id는 Supabase 계정 UUID(profiles.id)다.
const U7 = "00000000-0000-4000-8000-000000000007";
const U8 = "00000000-0000-4000-8000-000000000008";
const U9 = "00000000-0000-4000-8000-000000000009";

function fixture(t) {
  // SQL의 회원 조건과 변경 결과만 검사한다. PostgreSQL의 잠금·동시성은 재현하지 않는다.
  const memory = new DatabaseSync(":memory:");
  t.after(() => memory.close());
  memory.exec(`
    CREATE TABLE profiles (id TEXT PRIMARY KEY, deleted_at TEXT);
    CREATE TABLE brands (id INTEGER PRIMARY KEY, name TEXT);
    CREATE TABLE perfumes (id INTEGER PRIMARY KEY, name TEXT, brand_id INTEGER DEFAULT 1,
      price TEXT, description TEXT, volume_ml INTEGER, image_url TEXT, status TEXT, stock INTEGER);
    CREATE TABLE cart_items (id INTEGER PRIMARY KEY, user_id TEXT, perfume_id INTEGER,
      quantity INTEGER, created_at TEXT);
    INSERT INTO profiles VALUES ('${U7}',NULL),('${U8}',NULL),('${U9}','deleted');
    INSERT INTO brands VALUES (1,'테스트');
    INSERT INTO perfumes (id,name,price,status,stock) VALUES
      (11,'배','90000','ON_SALE',5),(25,'무화과','10000','ON_SALE',3),
      (31,'품절','15000','SOLD_OUT',5),(32,'숨김','15000','HIDDEN',5);
    INSERT INTO cart_items VALUES (41,'${U7}',11,2,NULL),(42,'${U8}',11,1,NULL);
  `);
  const log = [], paths = [], releases = [];
  const ctx = { user: U7, memory, log, paths, releases };
  function query(sql, args = []) {
    log.push(sql);
    const params = [];
    const text = sql.replace("BEGIN ISOLATION LEVEL READ COMMITTED", "BEGIN")
      .replace(/ FOR (UPDATE|SHARE)$/, "")
      .replace(/\$(\d+)/g, (_, index) => {
        params.push(args[index - 1]);
        return "?";
      });
    const stmt = memory.prepare(text);
    if (text.startsWith("SELECT")) {
      const rows = stmt.all(...params);
      return { rows, rowCount: rows.length };
    }
    return { rowCount: stmt.run(...params).changes };
  }
  const client = { query, release: (discard) => releases.push(discard) };
  const pool = { query, connect: async () => client };
  const imports = {
    "server-only": {},
    "@/lib/cart-user": { getCartUserId: async () => ctx.user },
    "@/lib/db": { pool },
    "next/cache": { revalidatePath: (path) => paths.push(path) },
  };
  return Object.assign(ctx, load("lib/actions/cart.ts", imports), load("lib/cart.ts", imports), { pool });
}

test("회원 id는 로그인한 Supabase 계정 id, 로그인 전에는 null", async () => {
  let current = null;
  const { getCartUserId } = load("lib/cart-user.ts", {
    "server-only": {},
    "@/lib/auth": { getCurrentUser: async () => current },
  });
  assert.equal(await getCartUserId(), null);
  current = { id: U7, email: "a@example.com" };
  assert.equal(await getCartUserId(), U7);
});

test("행 41의 2 → 3, 같은 요청의 재전송 차단, 합계 재계산", async (t) => {
  const c = fixture(t);
  assert.deepEqual(math.totals(await c.getCartItems()), { subtotal: 180000, shipping: 3000, total: 183000 });
  assert.equal((await c.updateQuantity(41, 3, 2)).ok, true);
  const repeated = await c.updateQuantity(41, 3, 2);
  assert.equal(repeated.ok, false);
  assert.match(repeated.message, /새로고침/);
  const rows = await c.getCartItems();
  assert.deepEqual(rows.map(r => [r.id, r.perfume_id, r.quantity]), [[41, 11, 3]]);
  assert.deepEqual(math.totals(rows), { subtotal: 270000, shipping: 0, total: 270000 });
  assert.deepEqual(c.paths, ["/cart"]);
  assert.deepEqual(c.releases, [false, false]);
  assert.equal(c.log.filter(s => s.startsWith("UPDATE")).length, 1);
});

test("미인증은 DB 호출 0회, 탈퇴 회원은 변경 불가", async (t) => {
  const c = fixture(t);
  c.user = null;
  assert.equal(await c.getCartItems(), null);
  for (const user of [null, U9]) {
    c.user = user;
    for (const action of [() => c.updateQuantity(41, 3, 2), () => c.addToCart(25, 1),
      () => c.removeItem(41), c.clearCart]) {
      assert.equal((await action()).ok, false);
    }
    if (user === null) assert.equal(c.log.length, 0);
  }
  assert.equal(c.log.filter(s => s.startsWith("ROLLBACK")).length, 4);
  assert.deepEqual(c.paths, []);
});

test("/cart는 로그인 전 리다이렉트하고 회원 확인 후 본인 행만 전달", async (t) => {
  const c = fixture(t);
  const { default: Page } = load("app/(shop)/cart/page.tsx", {
    "react/jsx-runtime": jsx,
    react: { Suspense: "suspense" },
    "next/navigation": { redirect: (url) => { throw new Error(url); } },
    "@/components/cart/Cart": { default: "cart" },
    "@/components/ui/ScentLoading": { default: "loading" },
    "@/components/ui/Shop.module.css": { default: {} },
    "@/lib/cart": c,
  });
  const member = Page().props.children.find(x => x.type === "suspense").props.children;
  c.user = null;
  await assert.rejects(member.type(), /login\?next=\/cart/);
  assert.equal(c.log.length, 0);
  c.user = U7;
  const result = await member.type();
  assert.equal(result.type, "cart");
  assert.deepEqual(result.props.rows.map(r => r.id), [41]);
  assert.equal(result.props.rows[0].price, 90000);
  assert.equal("user_id" in result.props.rows[0], false);
});

test("다른 회원의 행 조회·수정·삭제 불가, 비우기는 본인만", async (t) => {
  const c = fixture(t);
  assert.deepEqual((await c.getCartItems()).map(r => r.id), [41]);
  assert.equal((await c.updateQuantity(42, 2, 1)).ok, false);
  assert.equal((await c.removeItem(42)).ok, false);
  assert.equal((await c.addToCart(11, 1)).ok, true);
  assert.equal((await c.clearCart()).ok, true);
  assert.deepEqual(await c.getCartItems(), []);
  c.user = U8;
  assert.deepEqual((await c.getCartItems()).map(r => [r.id, r.quantity]), [[42, 1]]);
  assert.deepEqual(c.paths, ["/cart", "/cart"]);
});

test("잘못된 번호·증가분·목표·기존 수량 거절", async (t) => {
  const c = fixture(t);
  for (const n of [0, -1, 1.5, NaN, Infinity, "2", null, 2147483648]) {
    for (const action of [() => c.addToCart(11, n), () => c.addToCart(n, 1),
      () => c.updateQuantity(41, n, 2), () => c.updateQuantity(41, 3, n),
      () => c.updateQuantity(n, 3, 2), () => c.removeItem(n)]) {
      assert.equal((await action()).ok, false);
    }
  }
  assert.equal(c.log.some(s => /^(INSERT|UPDATE|DELETE)/.test(s)), false);
  assert.deepEqual(c.paths, []);
});

test("재담기 증가분 합산, 최초 한 행만 생성, 재고 일치와 초과 구분", async (t) => {
  const c = fixture(t);
  for (const delta of [1, 2]) assert.equal((await c.addToCart(25, delta)).ok, true);
  assert.equal((await c.addToCart(25, 1)).ok, false);
  assert.equal((await c.updateQuantity(41, 6, 2)).ok, false);
  assert.equal((await c.updateQuantity(41, 5, 2)).ok, true);
  const items = await c.getCartItems();
  assert.deepEqual(items.map(r => [r.perfume_id, r.quantity]), [[25, 3], [11, 5]]);
  assert.equal(c.log.filter(s => s.startsWith("INSERT")).length, 1);
  assert.equal(c.log[0], "BEGIN ISOLATION LEVEL READ COMMITTED");
  assert.match(c.log[1], /FROM profiles .*deleted_at IS NULL FOR UPDATE/);
  assert.match(c.log[2], /FROM cart_items .*FOR UPDATE/);
  assert.match(c.log[3], /FROM perfumes .*FOR SHARE/);
});

test("두 담기 요청이 겹쳐도 회원 잠금 대기 후에는 한 행에 누적한다 (모의)", async (t) => {
  const c = fixture(t);
  const client = await c.pool.connect();
  let waiting = 0;
  let lock;
  // SQLite 연결은 하나다. 회원 행을 잠그는 SQL에서 대기시키고
  // 앞선 쓰기가 끝난 뒤 다음 트랜잭션을 시작해 READ COMMITTED의 읽기 순서를 흉내 낸다.
  c.pool.connect = async () => {
    let begin;
    let releaseLock;
    return {
      async query(sql, args) {
        if (sql.startsWith("BEGIN")) {
          begin = sql;
          return;
        }
        if (/FROM profiles .*FOR UPDATE/.test(sql)) {
          assert.deepEqual(args, [U7]);
          if (lock) {
            waiting++;
            await lock;
          }
          lock = new Promise(resolve => {
            releaseLock = () => {
              lock = undefined;
              resolve();
            };
          });
          client.query(begin);
        }
        return client.query(sql, args);
      },
      release(discard) {
        releaseLock?.();
        client.release(discard);
      },
    };
  };

  const results = await Promise.all([c.addToCart(25, 1), c.addToCart(25, 1)]);
  assert.equal(waiting, 1);
  assert.deepEqual(results, [{ ok: true }, { ok: true }]);
  const rows = (await c.getCartItems()).filter(row => row.perfume_id === 25);
  assert.deepEqual(rows.map(row => row.quantity), [2]);
  const writes = c.log
    .filter(sql => /^(INSERT|UPDATE|COMMIT)/.test(sql))
    .map(sql => sql.split(" ")[0]);
  assert.deepEqual(writes, ["INSERT", "COMMIT", "UPDATE", "COMMIT"]);
  assert.deepEqual(c.paths, ["/cart", "/cart"]);
});

test("품절·숨김·없는 향수 및 기존 중복 거절, 판매 중지 후에도 삭제 가능", async (t) => {
  const c = fixture(t);
  for (const id of [31, 32, 777]) assert.equal((await c.addToCart(id, 1)).ok, false);
  c.memory.exec(`INSERT INTO cart_items VALUES (43,'${U7}',11,1,NULL)`);
  assert.equal((await c.addToCart(11, 1)).ok, false);
  assert.equal(math.canOrder(await c.getCartItems()), false);
  c.memory.exec("UPDATE perfumes SET status = 'HIDDEN' WHERE id = 11");
  assert.equal((await c.updateQuantity(41, 1, 2)).ok, false);
  assert.equal((await c.removeItem(41)).ok, true);
  assert.deepEqual((await c.getCartItems()).map(r => r.id), [43]);
});

test("SQL 오류 시 원복·연결 반환, 연결 실패 시에도 내부 오류 숨김", async (t) => {
  const c = fixture(t);
  c.memory.exec("CREATE TRIGGER reject_update AFTER UPDATE ON cart_items BEGIN SELECT RAISE(FAIL, 'internal'); END");
  const failure = await c.updateQuantity(41, 3, 2);
  assert.equal(failure.ok, false);
  assert.doesNotMatch(failure.message, /internal/);
  assert.equal(c.log.at(-1), "ROLLBACK");
  assert.deepEqual(c.releases, [false]);
  assert.equal((await c.getCartItems())[0].quantity, 2);
  c.pool.connect = async () => { throw new Error("internal"); };
  const result = await c.clearCart();
  assert.equal(result.ok, false);
  assert.doesNotMatch(result.message, /internal/);
  assert.deepEqual(c.paths, []);
});

// 렌더러 없이 실제 컴포넌트의 핸들러와 인자, 재진입 방지만 검사한다.
function cartView(actions, confirm) {
  const state = [], busy = { current: false };
  let index, inflight;
  const react = {
    useState(initial) {
      const key = index++;
      if (!(key in state)) state[key] = initial;
      return [state[key], (value) => { state[key] = value; }];
    },
    useRef: () => busy,
    useTransition: () => [false, (fn) => { inflight = fn(); }],
  };
  const common = {
    "react/jsx-runtime": jsx,
    "@/components/ui/Button": { default: "button", LinkButton: "a" },
    "next/image": { default: "img" },
    "@/components/ui/Shop.module.css": { default: {} },
    "./Cart.module.css": { default: {} },
    "@/lib/cart-totals": math,
  };
  const { default: Cart } = load("components/cart/Cart.tsx", {
    ...common, react, "@/lib/actions/cart": actions,
    "./CartItem": load("components/cart/CartItem.tsx", common),
    "./CartSummary": load("components/cart/CartSummary.tsx", common),
  }, { confirm });
  function render(rows) {
    index = 0;
    const elements = [];
    function visit(node) {
      if (Array.isArray(node)) return node.forEach(visit);
      if (!node?.props) return;
      if (typeof node.type === "function") return visit(node.type(node.props));
      elements.push(node.props);
      visit(node.props.children);
    }
    visit(Cart({ rows }));
    return elements;
  }
  return { render, settled: () => inflight };
}

test("비우기 취소 0회, 더블 클릭 1회, 실패 안내와 재시도", async (t) => {
  const c = fixture(t);
  const rows = await c.getCartItems();
  let accept = false, requests = 0;
  const view = cartView({
    clearCart: async () => {
      requests++;
      if (requests === 1) return { ok: false, message: "비우기 실패" };
      return c.clearCart();
    },
  }, () => accept);
  const clear = () => view.render(rows).find(p => p.children === "전체 비우기").onClick;
  clear()();
  assert.equal(requests, 0);
  accept = true;
  const click = clear();
  click();
  click();
  await view.settled();
  assert.equal(requests, 1);
  assert.equal(view.render(rows).find(p => p.role === "alert").children, "비우기 실패");
  clear()();
  await view.settled();
  assert.equal(requests, 2);
  assert.deepEqual(await c.getCartItems(), []);
  assert.equal(view.render([]).some(p => p.role === "alert"), false);
});

test("실제 버튼에서 행 ID와 향수 ID 구분, 수량 변경·삭제·다시 담기", async (t) => {
  const c = fixture(t);
  const calls = [];
  const actions = Object.fromEntries(["updateQuantity", "removeItem", "addToCart"].map(name =>
    [name, (...args) => { calls.push([name, ...args]); return c[name](...args); }]));
  const view = cartView(actions);
  const render = async () => view.render(await c.getCartItems());
  (await render()).find(p => p["aria-label"] === "배 수량 늘리기").onClick();
  await view.settled();
  const updated = await render();
  assert.ok(updated.filter(p => p.children?.[0] === "270,000").length >= 2);
  updated.find(p => p["aria-label"] === "배 삭제").onClick();
  await view.settled();
  assert.deepEqual(await c.getCartItems(), []);
  const add = (await render()).find(p => p.children?.[1] === "병 다시 담기").onClick;
  add();
  add();
  await view.settled();
  assert.deepEqual(calls, [["updateQuantity", 41, 3, 2], ["removeItem", 41], ["addToCart", 11, 3]]);
  assert.deepEqual((await c.getCartItems()).map(r => [r.perfume_id, r.quantity]), [[11, 3]]);
  assert.deepEqual(c.paths, ["/cart", "/cart", "/cart"]);
});
