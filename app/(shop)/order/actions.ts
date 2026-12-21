"use server";
// 주문서의 서버 동작: 상품 빼기, 모의 결제(주문 만들기)

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { pool } from "@/lib/db";
import { getUserId } from "../../../lib/session";
import { calcAmounts, PHONE_RE, type PlaceOrderResult } from "./order-utils";

// 주문서에서 상품 하나 빼기 (장바구니에서 지워요)
export async function removeOrderLine(cartItemId: number): Promise<void> {
  const userId = await getUserId();
  if (!userId) redirect("/login?next=/order");

  await pool.query(`DELETE FROM cart_items WHERE id = $1 AND user_id = $2`, [
    cartItemId,
    userId,
  ]);
  revalidatePath("/order");
}

// 예: ORD-20261221-483920
function makeOrderNumber() {
  const d = new Date();
  const ymd =
    d.getFullYear().toString() +
    String(d.getMonth() + 1).padStart(2, "0") +
    String(d.getDate()).padStart(2, "0");
  const rand = Math.floor(Math.random() * 1_000_000)
    .toString()
    .padStart(6, "0");
  return `ORD-${ymd}-${rand}`;
}

class OrderError extends Error {}

// 모의 결제 완료: orders + order_items 만들기, 재고 줄이기, 장바구니 비우기
export async function placeOrder(input: {
  recipientName: string;
  recipientPhone: string;
  shippingAddress: string;
}): Promise<PlaceOrderResult> {
  const userId = await getUserId();
  if (!userId) redirect("/login?next=/order");

  const name = input.recipientName.trim();
  const phone = input.recipientPhone.trim();
  const address = input.shippingAddress.trim();
  if (!name || !address) {
    return { ok: false, message: "받는 사람과 주소를 입력해 주세요." };
  }
  if (!PHONE_RE.test(phone)) {
    return {
      ok: false,
      message: "연락처를 010-0000-0000 형식으로 입력해 주세요.",
    };
  }

  let orderId: number;
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    // 1. 장바구니를 가져오면서 향수 행을 잠가요(동시 주문으로 재고가 음수가 되지 않게).
    const { rows: cart } = await client.query<{
      perfume_id: number;
      quantity: number;
      name: string;
      price: number;
      stock: number;
      status: string;
    }>(
      `SELECT c.perfume_id, c.quantity, p.name, p.price, p.stock, p.status
         FROM cart_items c
         JOIN perfumes p ON p.id = c.perfume_id
        WHERE c.user_id = $1
        ORDER BY c.id
          FOR UPDATE OF p`,
      [userId],
    );

    if (cart.length === 0) throw new OrderError("주문할 상품이 없어요.");
    for (const c of cart) {
      if (c.status !== "ON_SALE")
        throw new OrderError(`${c.name}은(는) 지금 판매하지 않아요.`);
      if (c.stock < c.quantity)
        throw new OrderError(`${c.name}의 재고가 ${c.stock}개뿐이에요.`);
    }

    // 2. 금액은 화면 값이 아니라 DB 가격으로 다시 계산해요(배송비 포함).
    const { total } = calcAmounts(cart);

    const {
      rows: [order],
    } = await client.query<{ id: number }>(
      `INSERT INTO orders
         (order_number, user_id, total_price,
          recipient_name, recipient_phone, shipping_address)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id`,
      [makeOrderNumber(), userId, total, name, phone, address],
    );

    // 3. 주문 당시 이름 · 가격을 order_items 에 따로 저장하고 재고를 줄여요.
    for (const c of cart) {
      await client.query(
        `INSERT INTO order_items
           (order_id, perfume_id, perfume_name, unit_price, quantity)
         VALUES ($1, $2, $3, $4, $5)`,
        [order.id, c.perfume_id, c.name, c.price, c.quantity],
      );
      await client.query(
        `UPDATE perfumes SET stock = stock - $1 WHERE id = $2`,
        [c.quantity, c.perfume_id],
      );
    }

    // 4. 장바구니 비우기
    await client.query(`DELETE FROM cart_items WHERE user_id = $1`, [userId]);

    await client.query("COMMIT");
    orderId = order.id;
  } catch (e) {
    await client.query("ROLLBACK");
    if (e instanceof OrderError) return { ok: false, message: e.message };
    console.error("주문 실패", e);
    return {
      ok: false,
      message: "주문을 처리하지 못했어요. 다시 시도해 주세요.",
    };
  } finally {
    client.release();
  }

  revalidatePath("/cart");
  redirect(`/order/complete/${orderId}`);
}
