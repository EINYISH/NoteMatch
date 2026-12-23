const BASE = "http://localhost";

/**
 * 로그인 뒤에 돌아갈 주소(next)를 검사한다. 같은 사이트 안의 경로만 허용하고 나머지는 "/" 로 바꾼다.
 * 브라우저는 "/\evil.com" 이나 탭이 섞인 "/⇥/evil.com" 도 외부 주소로 읽으므로 URL 로 해석한 뒤 판단한다.
 */
export function safeNext(raw: string | null | undefined): string {
  if (!raw?.startsWith("/") || !URL.canParse(raw, BASE)) return "/";
  const url = new URL(raw, BASE);
  if (url.origin !== BASE || url.pathname.startsWith("//")) return "/";
  return url.pathname + url.search + url.hash;
}
