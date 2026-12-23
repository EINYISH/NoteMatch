import "server-only";
import { getCartUserId } from "@/lib/cart-user";
import { pool } from "@/lib/db";
import type { CartLine } from "@/lib/types";

type CartRow = Omit<CartLine, "price"> & { price: string | number };

export async function getCartItems(): Promise<CartLine[] | null> {
  const userId = await getCartUserId();
  if (userId === null) return null;

  const { rows } = await pool.query<CartRow>(
    `SELECT c.id, c.perfume_id, c.quantity, p.name, b.name AS brand_name,
            p.price, p.description, p.volume_ml, p.image_url, p.status, p.stock
       FROM cart_items c
       JOIN profiles u ON u.id = c.user_id AND u.deleted_at IS NULL
       JOIN perfumes p ON p.id = c.perfume_id
       JOIN brands b ON b.id = p.brand_id
      WHERE c.user_id = $1
      ORDER BY c.created_at DESC, c.id DESC`,
    [userId],
  );
  return rows.map((row) => ({ ...row, price: Number(row.price) }));
}
