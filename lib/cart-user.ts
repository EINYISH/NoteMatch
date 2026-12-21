import "server-only";
import { getCurrentUser } from "@/lib/auth";

// 로그인한 Supabase 계정의 id(UUID)를 돌려준다. profiles.id, cart_items.user_id와 같은 값이다.
// 로그인하지 않았으면 null. 탈퇴(deleted_at) 여부는 조회·변경 쿼리에서 profiles로 다시 확인한다.
export async function getCartUserId(): Promise<string | null> {
  const user = await getCurrentUser();
  return user?.id ?? null;
}
