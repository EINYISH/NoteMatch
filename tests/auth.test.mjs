// node --test tests/auth.test.mjs
// 의존성은 명시적으로만 주입한다. 실제 Supabase, Next 서버를 로드하지 않는다.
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

const { safeNext } = load("lib/safe-next.ts");
const taste = load("lib/taste.ts", { "@/lib/validators": load("lib/validators.ts") });

test("사이트 안의 경로는 쿼리까지 그대로 돌려준다", () => {
  assert.equal(safeNext("/admin"), "/admin");
  assert.equal(safeNext("/admin/products?page=2&q=a"), "/admin/products?page=2&q=a");
});

test("비었거나 외부로 나가는 주소는 메인으로 바꾼다", () => {
  for (const raw of [
    null,
    undefined,
    "",
    "admin",
    "https://evil.com",
    "//evil.com",
    "/\\evil.com",
    "/\t/evil.com",
    "/.//evil.com",
    "javascript:alert(1)",
  ]) {
    assert.equal(safeNext(raw), "/", JSON.stringify(raw));
  }
});

// login 을 실행하고 redirect 로 이동한 주소를 돌려준다
async function loginRedirect(fields, error = null, { withdrawn = false, calls = [] } = {}) {
  const { login } = load("lib/actions/auth.ts", {
    "next/cache": { revalidatePath() {} },
    "next/navigation": {
      redirect(url) {
        throw Object.assign(new Error("redirect"), { url });
      },
    },
    "../supabase/server": {
      createClient: async () => ({
        auth: {
          signInWithPassword: async () => ({ data: { user: error ? null : { id: "u1" } }, error }),
          signOut: async () => calls.push("signOut"),
        },
      }),
    },
    "@/lib/safe-next": { safeNext },
    "@/lib/taste": taste,
    "@/lib/auth": { isWithdrawn: async () => withdrawn },
  });
  const formData = new FormData();
  for (const [key, value] of Object.entries(fields)) formData.set(key, value);
  try {
    await login(formData);
  } catch (e) {
    if (e.url) return e.url;
    throw e;
  }
}

const account = { email: "a@example.com", password: "test-password" };

test("로그인하면 원래 가려던 화면으로 간다", async () => {
  assert.equal(await loginRedirect({ ...account, next: "/admin/orders?page=2" }), "/admin/orders?page=2");
  assert.equal(await loginRedirect(account), "/");
  assert.equal(await loginRedirect({ ...account, next: "//evil.com" }), "/");
});

test("로그인에 실패해도 원래 가려던 화면을 잊지 않는다", async () => {
  const url = new URL(
    await loginRedirect({ ...account, next: "/admin?a=1&b=2" }, { code: "invalid_credentials" }),
    "http://localhost",
  );
  assert.equal(url.pathname, "/login");
  assert.ok(url.searchParams.get("error"));
  assert.equal(url.searchParams.get("next"), "/admin?a=1&b=2");
});

test("탈퇴한 회원이 로그인하면 바로 로그아웃하고 로그인 화면으로 돌려보낸다", async () => {
  const calls = [];
  const url = new URL(await loginRedirect(account, null, { withdrawn: true, calls }), "http://localhost");
  assert.equal(url.pathname, "/login");
  assert.match(url.searchParams.get("error"), /탈퇴한 계정/);
  assert.deepEqual(calls, ["signOut"]);
});

test("탈퇴한 회원은 로그인이 남아 있어도 비로그인으로 본다", async () => {
  const current = (rowCount) =>
    load("lib/auth.ts", {
      "server-only": {},
      "next/cache": { io: async () => {} },
      "next/navigation": { redirect() {} },
      "@/lib/supabase/server": {
        createClient: async () => ({ auth: { getUser: async () => ({ data: { user: { id: "u1" } } }) } }),
      },
      "@/lib/db": { pool: { query: async () => ({ rowCount }) } },
    }).getCurrentUser();
  assert.equal(await current(1), null);
  assert.deepEqual(await current(0), { id: "u1" });
});

// 탈퇴를 실행하고 돌아온 값과 로그아웃 여부를 돌려준다
async function withdraw(query) {
  let loggedOut = false;
  const { withdrawProfile } = load("lib/actions/member.ts", {
    "@/lib/db": { pool: { query } },
    "@/lib/auth": { requireUser: async () => ({ id: "u1" }) },
    "next/cache": { revalidatePath() {} },
    "next/navigation": { redirect() {} },
    "@/lib/actions/auth": { logout: async () => void (loggedOut = true) },
    "@/lib/supabase/server": {},
    "@/lib/taste": taste,
  });
  const result = await withdrawProfile();
  return { result, loggedOut };
}

test("탈퇴하면 본인만 탈퇴 처리하고 로그아웃한다", async () => {
  let params;
  const { result, loggedOut } = await withdraw(async (_sql, p) => ((params = p), { rowCount: 1 }));
  assert.deepEqual(params, ["u1"]);
  assert.equal(result, undefined);
  assert.equal(loggedOut, true);
});

test("탈퇴에 실패하면 로그아웃하지 않고 이유를 알린다", async (t) => {
  t.mock.method(console, "error", () => {});
  for (const query of [async () => ({ rowCount: 0 }), async () => { throw new Error("db"); }]) {
    const { result, loggedOut } = await withdraw(query);
    assert.ok(result.message);
    assert.equal(loggedOut, false);
  }
});

// 회원가입을 실행하고 Supabase에 보낸 값, 이동한 주소, 화면에 돌려준 값을 모은다
async function join(fields, { error = null, session = null, isEmailTaken = async () => false } = {}) {
  const out = {};
  const { signup } = load("lib/actions/auth.ts", {
    "next/cache": { revalidatePath() {} },
    "next/navigation": {
      redirect(url) {
        throw Object.assign(new Error("redirect"), { url });
      },
    },
    "../supabase/server": {
      createClient: async () => ({
        auth: { signUp: async (input) => ((out.sent = input), { data: { session }, error }) },
      }),
    },
    "@/lib/safe-next": { safeNext },
    "@/lib/taste": taste,
    "@/lib/auth": { isEmailTaken },
  });
  const formData = new FormData();
  for (const [key, value] of Object.entries(fields)) {
    for (const item of [value].flat()) formData.append(key, item);
  }
  try {
    out.state = await signup({}, formData);
  } catch (e) {
    if (!e.url) throw e;
    out.url = e.url;
  }
  return out;
}

const newbie = { ...account, passwordConfirm: account.password, nickname: "새싹", price: "" };

test("가입할 때 고른 취향을 함께 저장하고, 선택지에 없는 값은 버린다", async () => {
  const { sent, url } = await join(
    { ...newbie, scents: ["우디", "플로럴", "없는 향"], seasons: "봄", price: "5만원 미만" },
    { session: {} },
  );
  assert.deepEqual(sent.options.data, {
    nickname: "새싹",
    taste: { scents: ["플로럴", "우디"], seasons: ["봄"], price: "5만원 미만" },
  });
  assert.equal(url, "/mypage/taste");
});

test("취향을 고르지 않아도 가입할 수 있다", async () => {
  const { sent, url } = await join(newbie, { session: {} });
  assert.deepEqual(sent.options.data, { nickname: "새싹" });
  assert.equal(url, "/");
  assert.match((await join(newbie)).url, /^\/signup\?message=/);
});

test("가입에 실패하면 비밀번호를 뺀 입력값과 취향을 돌려준다", async () => {
  const { sent, state } = await join({ ...newbie, passwordConfirm: "different", scents: "그린" });
  assert.equal(sent, undefined);
  assert.match(state.error, /비밀번호가 서로/);
  assert.deepEqual(state.taste, { scents: ["그린"], seasons: [], price: null });
  assert.equal(state.email, account.email);
  assert.ok(!JSON.stringify(state).includes(account.password));
});

test("저장된 취향이 없거나 모양이 달라도 빈 취향으로 읽는다", () => {
  for (const raw of [undefined, null, "우디", { scents: "우디", seasons: 1, price: "공짜" }]) {
    assert.deepEqual(taste.readTaste(raw), taste.EMPTY_TASTE);
  }
});

test("이미 가입된 이메일이거나 확인하지 못하면 가입 요청을 보내지 않는다", async (t) => {
  t.mock.method(console, "error", () => {});
  const taken = await join(newbie, { isEmailTaken: async (email) => email === account.email });
  assert.equal(taken.sent, undefined);
  assert.match(taken.state.error, /이미 가입된 이메일/);
  const failed = await join(newbie, { isEmailTaken: async () => { throw new Error("db"); } });
  assert.equal(failed.sent, undefined);
  assert.match(failed.state.error, /확인하지 못했어요/);
});
