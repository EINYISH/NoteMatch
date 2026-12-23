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
async function loginRedirect(fields, error = null) {
  const { login } = load("lib/actions/auth.ts", {
    "next/cache": { revalidatePath() {} },
    "next/navigation": {
      redirect(url) {
        throw Object.assign(new Error("redirect"), { url });
      },
    },
    "../supabase/server": {
      createClient: async () => ({
        auth: { signInWithPassword: async () => ({ error }) },
      }),
    },
    "@/lib/safe-next": { safeNext },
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
