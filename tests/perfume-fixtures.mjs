import { readFileSync } from "node:fs";
import ts from "typescript";

// 프로젝트와 같은 TS 소스를 Node 테스트에서 직접 실행한다.
export function load(path, imports = {}) {
  const source = readFileSync(new URL("../components/perfume/" + path, import.meta.url), "utf8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
  });
  const result = {};
  new Function("exports", "require", outputText)(result, (key) => {
    if (!Object.hasOwn(imports, key)) throw new Error("Unexpected import: " + key);
    return imports[key];
  });
  return result;
}
export const catalog = JSON.parse(readFileSync(new URL("../lib/notes/catalog.json", import.meta.url)));
export const dictionary = load("../../lib/notes/index.ts", { "./catalog.json": { default: catalog } });

export const profile = load("visual/profile.ts", { "@/lib/notes": dictionary });
