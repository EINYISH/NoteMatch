import "server-only";
import { pool } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import type { Profile, Order, OrderItem } from "@/lib/types";

export async function getMyProfile(): Promise<Profile | null> {
  const user = await requireUser();

  const { rows } = await pool.query<Profile>(
    `SELECT id, email, name, phone, address,
            role, created_at, deleted_at
     FROM public.profiles
     WHERE id = $1 AND deleted_at IS NULL`,
    [user.id],
  );

  return rows[0] ?? null;
}

export type MyOrderSummary = Pick<
  Order,
  "id" | "order_number" | "created_at" | "status" | "total_price"
> & {
  perfume_names: string | null;
};

export async function getMyOrders(): Promise<MyOrderSummary[]> {
  const user = await requireUser();

  const { rows } = await pool.query<MyOrderSummary>(
    `SELECT o.id, o.order_number, o.created_at,
            o.status, o.total_price,
            (
              SELECT string_agg(oi.perfume_name, ', ' ORDER BY oi.id)
              FROM public.order_items oi
              WHERE oi.order_id = o.id
            ) AS perfume_names
     FROM public.orders o
     JOIN public.profiles p ON p.id = o.user_id
     WHERE o.user_id = $1 AND p.deleted_at IS NULL
     ORDER BY o.created_at DESC, o.id DESC`,
    [user.id],
  );

  return rows;
}
export async function getMyOrderDetail(id: string) {
  const user = await requireUser();
  const orderId = Number(id);

  if (!Number.isInteger(orderId) || orderId < 1 || orderId > 2147483647) {
    return null;
  }

  const { rows } = await pool.query<Omit<Order, "user_id">>(
    `SELECT o.id, o.order_number, o.status, o.total_price,
            o.recipient_name, o.recipient_phone,
            o.shipping_address, o.created_at
     FROM public.orders o
     JOIN public.profiles p ON p.id = o.user_id
     WHERE o.id = $1 AND o.user_id = $2
       AND p.deleted_at IS NULL`,
    [orderId, user.id],
  );

  const order = rows[0];

  if (!order) {
    return null;
  }

  const { rows: items } = await pool.query<OrderItem>(
    `SELECT i.id, i.order_id, i.perfume_id,
            i.perfume_name, i.unit_price, i.quantity
     FROM public.order_items i
     JOIN public.orders o ON o.id = i.order_id
     JOIN public.profiles p ON p.id = o.user_id
     WHERE i.order_id = $1 AND o.user_id = $2
       AND p.deleted_at IS NULL
     ORDER BY i.id`,
    [orderId, user.id],
  );

  return { order, items };
}
