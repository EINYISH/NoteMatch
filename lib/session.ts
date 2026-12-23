import "server-only";
import { getCartUserId } from "@/lib/cart-user";

// 로그인한 Supabase 계정의 id(UUID)를 돌려줘요. profiles.id, orders.user_id, cart_items.user_id와 같은 값이에요.
// 로그인하지 않았으면 null.
export async function getUserId(): Promise<string | null> {
  return getCartUserId();
}
