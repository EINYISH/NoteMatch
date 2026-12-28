// 관리자 서버 액션. 주소만 알면 누구나 부를 수 있으므로 모두 requireAdmin() 으로 시작한다.
"use server";

import { revalidatePath, updateTag } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { pool } from "@/lib/db";
import { PERFUMES_TAG } from "@/lib/perfumes";
import type { OrderStatus } from "@/lib/types";

export type AdminResult = { ok: true } | { ok: false; message: string };
class AdminError extends Error {}

const isId = (id: unknown) =>
  Number.isInteger(id) && Number(id) >= 1 && Number(id) <= 2_147_483_647;

/** 상품 숨김. 쇼핑몰에서만 빠지고 상품과 지난 주문 내역은 그대로 남는다. */
export async function hidePerfume(id: number): Promise<AdminResult> {
  await requireAdmin();

  if (!isId(id)) {
    return { ok: false, message: "상품 번호가 올바르지 않습니다." };
  }

  try {
    const { rowCount } = await pool.query(
      "UPDATE perfumes SET status = 'HIDDEN' WHERE id = $1",
      [id],
    );
    if (rowCount !== 1) return { ok: false, message: "상품을 찾을 수 없습니다." };
  } catch (error) {
    console.error("상품 숨김 실패", error);
    return { ok: false, message: "숨기지 못했습니다. 잠시 후 다시 시도해 주세요." };
  }

  updateTag(PERFUMES_TAG);
  return { ok: true };
}

// Postgres 오류 코드: 다른 표가 참조하는 줄은 지울 수 없다
const FOREIGN_KEY_VIOLATION = "23503";

/**
 * 상품 삭제. 되돌릴 수 없다. 장바구니에 담긴 것은 DB 가 함께 지운다.
 * 주문된 적이 있는 상품은 주문 내역(order_items)이 참조하므로 DB 가 삭제를 막는다.
 */
export async function deletePerfume(id: number): Promise<AdminResult> {
  await requireAdmin();

  if (!isId(id)) {
    return { ok: false, message: "상품 번호가 올바르지 않습니다." };
  }

  try {
    const { rowCount } = await pool.query("DELETE FROM perfumes WHERE id = $1", [id]);
    if (rowCount !== 1) return { ok: false, message: "상품을 찾을 수 없습니다." };
  } catch (error) {
    if ((error as { code?: string }).code === FOREIGN_KEY_VIOLATION) {
      return {
        ok: false,
        message: "주문 내역이 있는 상품은 삭제할 수 없습니다. 쇼핑몰에서 빼려면 숨김을 이용해 주세요.",
      };
    }
    console.error("상품 삭제 실패", error);
    return { ok: false, message: "삭제하지 못했습니다. 새로고침해서 상태를 확인해 주세요." };
  }

  updateTag(PERFUMES_TAG);
  return { ok: true };
}

const ORDER_STATUSES: OrderStatus[] = ["PAID", "SHIPPING", "DELIVERED", "CANCELLED"];

/** 주문 상태 변경. 취소하면 주문 수량만큼 재고를 되돌리고, 취소한 주문은 다시 바꿀 수 없다. */
export async function updateOrderStatus(id: number, status: OrderStatus): Promise<AdminResult> {
  await requireAdmin();

  if (!isId(id) || !ORDER_STATUSES.includes(status)) {
    return { ok: false, message: "주문 번호나 상태가 올바르지 않습니다." };
  }

  try {
    const db = await pool.connect();
    try {
      await db.query("BEGIN");
      // 주문을 잠가, 두 관리자가 동시에 취소해도 재고를 한 번만 되돌린다
      const { rows } = await db.query<{ status: OrderStatus }>(
        "SELECT status FROM orders WHERE id = $1 FOR UPDATE",
        [id],
      );
      if (!rows[0]) throw new AdminError("주문을 찾을 수 없습니다.");
      if (rows[0].status === "CANCELLED") {
        throw new AdminError("이미 취소된 주문은 상태를 바꿀 수 없습니다.");
      }

      await db.query("UPDATE orders SET status = $1 WHERE id = $2", [status, id]);
      if (status === "CANCELLED") {
        await db.query(
          `UPDATE perfumes p SET stock = p.stock + i.quantity
             FROM (SELECT perfume_id, SUM(quantity)::int AS quantity
                     FROM order_items WHERE order_id = $1 GROUP BY perfume_id) i
            WHERE p.id = i.perfume_id`,
          [id],
        );
      }
      await db.query("COMMIT");
    } catch (error) {
      await db.query("ROLLBACK");
      throw error;
    } finally {
      db.release();
    }
  } catch (error) {
    if (error instanceof AdminError) return { ok: false, message: error.message };
    console.error("주문 상태 변경 실패", error);
    return { ok: false, message: "저장하지 못했습니다. 새로고침해서 상태를 확인해 주세요." };
  }

  // 취소하면 재고와 판매량이 바뀌므로 쇼핑몰 상품 캐시도 새로 고친다
  if (status === "CANCELLED") updateTag(PERFUMES_TAG);
  else revalidatePath("/admin/orders");
  return { ok: true };
}
