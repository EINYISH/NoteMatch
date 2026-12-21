import "server-only";

// TODO(auth): lib/auth.ts가 검증한 세션의 활성 public.users.id를 연결한다.
// 내부 회원 ID와 연결되기 전에는 프록시를 통과해도 조회·변경을 허용하지 않는다.
export async function getCartUserId(): Promise<number | null> {
  return null;
}
