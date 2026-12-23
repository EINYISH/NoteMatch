"use server";

import { revalidatePath } from "next/cache";
import type { PoolClient } from "pg";
import { getCartUserId } from "@/lib/cart-user";
import { pool } from "@/lib/db";
import type { CartItem, Perfume } from "@/lib/types";

export type CartResult = { ok: true } | { ok: false; message: string };
// userId는 Supabase 계정 id(UUID 문자열)다. profiles.id, cart_items.user_id와 같다.
type Change = (db: PoolClient, userId: string) => Promise<void>;
class CartError extends Error {}

const stale = "장바구니가 변경됐습니다. 새로고침 후 다시 시도해 주세요.";

function positiveInt(value: number) {
  if (!Number.isInteger(value) || value < 1 || value > 2_147_483_647) {
    throw new CartError("번호와 수량은 허용 범위의 양의 정수여야 합니다.");
  }
}

async function changeCart(change: Change): Promise<CartResult> {
  try {
    const userId = await getCartUserId();
    if (userId === null) throw new CartError("로그인이 필요합니다.");

    const db = await pool.connect();
    let discard = false;
    try {
      await db.query("BEGIN ISOLATION LEVEL READ COMMITTED");
      // 빈 장바구니에도 회원(profiles) 행은 있다. 모든 쓰기 경로가 이 잠금을 먼저 얻어야
      // 대기한 요청의 다음 SELECT가 앞선 요청이 추가한 행을 볼 수 있다.
      const member = await db.query(
        "SELECT id FROM profiles WHERE id = $1 AND deleted_at IS NULL FOR UPDATE",
        [userId],
      );
      if (member.rowCount !== 1) throw new CartError("회원 상태를 확인해 주세요.");
      await change(db, userId);
      await db.query("COMMIT");
    } catch (error) {
      try {
        await db.query("ROLLBACK");
      } catch {
        discard = true;
      }
      throw error;
    } finally {
      db.release(discard);
    }
  } catch (error) {
    return {
      ok: false,
      message: error instanceof CartError ? error.message : "저장 여부를 새로고침으로 확인해 주세요.",
    };
  }

  revalidatePath("/cart");
  return { ok: true };
}

async function checkStock(db: PoolClient, perfumeId: number, quantity: number) {
  positiveInt(quantity);
  const { rows } = await db.query<Pick<Perfume, "status" | "stock">>(
    "SELECT status, stock FROM perfumes WHERE id = $1 FOR SHARE",
    [perfumeId],
  );
  const perfume = rows[0];
  if (perfume?.status !== "ON_SALE") throw new CartError("현재 판매하지 않는 향수입니다.");
  if (!Number.isInteger(perfume.stock) || quantity > perfume.stock) {
    throw new CartError("남은 재고보다 많이 담을 수 없습니다.");
  }
}

async function setQuantity(
  db: PoolClient,
  userId: string,
  itemId: number,
  previous: number,
  target: number,
) {
  const result = await db.query(
    `UPDATE cart_items SET quantity = $1
      WHERE id = $2 AND user_id = $3 AND quantity = $4`,
    [target, itemId, userId, previous],
  );
  if (result.rowCount !== 1) throw new CartError(stale);
}

export async function updateQuantity(
  itemId: number,
  targetQuantity: number,
  previousQuantity: number,
): Promise<CartResult> {
  return changeCart(async (db, userId) => {
    positiveInt(itemId);
    positiveInt(targetQuantity);
    positiveInt(previousQuantity);
    const { rows } = await db.query<Pick<CartItem, "perfume_id" | "quantity">>(
      "SELECT perfume_id, quantity FROM cart_items WHERE id = $1 AND user_id = $2 FOR UPDATE",
      [itemId, userId],
    );
    const item = rows[0];
    if (!item || item.quantity !== previousQuantity) throw new CartError(stale);
    await checkStock(db, item.perfume_id, targetQuantity);
    await setQuantity(db, userId, itemId, previousQuantity, targetQuantity);
  });
}

// /cart의 다시 담기와 향후 상품 상세에서 사용한다. increment는 기존 수량에 더할 병 수다.
// 별도 요청 두 건은 각각 더한다. 이 잠금은 동일 요청의 네트워크 재전송을 식별하지 않는다.
export async function addToCart(perfumeId: number, increment: number): Promise<CartResult> {
  return changeCart(async (db, userId) => {
    positiveInt(perfumeId);
    positiveInt(increment);
    const { rows } = await db.query<Pick<CartItem, "id" | "quantity">>(
      "SELECT id, quantity FROM cart_items WHERE user_id = $1 AND perfume_id = $2 FOR UPDATE",
      [userId, perfumeId],
    );
    if (rows.length > 1) {
      throw new CartError("같은 향수가 여러 줄에 있습니다. 중복 항목을 삭제해 주세요.");
    }
    const old = rows[0];
    if (old) positiveInt(old.quantity);
    const target = (old?.quantity ?? 0) + increment;
    await checkStock(db, perfumeId, target);
    if (old) {
      await setQuantity(db, userId, old.id, old.quantity, target);
    } else {
      const result = await db.query(
        "INSERT INTO cart_items (user_id, perfume_id, quantity) VALUES ($1, $2, $3)",
        [userId, perfumeId, target],
      );
      if (result.rowCount !== 1) throw new CartError(stale);
    }
  });
}

// 품절·숨김 항목도 정리할 수 있도록 삭제에는 판매 조건을 적용하지 않는다.
export async function removeItem(itemId: number): Promise<CartResult> {
  return changeCart(async (db, userId) => {
    positiveInt(itemId);
    const result = await db.query(
      "DELETE FROM cart_items WHERE id = $1 AND user_id = $2",
      [itemId, userId],
    );
    if (result.rowCount !== 1) throw new CartError(stale);
  });
}

export async function clearCart(): Promise<CartResult> {
  return changeCart(async (db, userId) => {
    await db.query("DELETE FROM cart_items WHERE user_id = $1", [userId]);
  });
}
