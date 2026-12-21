import type { CartLine } from "@/lib/types";

const FREE_SHIPPING_THRESHOLD = 200_000;
const SHIPPING_FEE = 3_000;

export function totals(rows: readonly Pick<CartLine, "price" | "quantity">[]) {
  const subtotal = rows.reduce((sum, row) => sum + row.price * row.quantity, 0);
  const shipping =
    rows.length === 0 || subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FEE;

  return { subtotal, shipping, total: subtotal + shipping };
}

type OrderLine = Pick<CartLine, "perfume_id" | "status" | "quantity" | "stock">;

export function canOrder(rows: readonly OrderLine[]): boolean {
  if (rows.length === 0) return false;

  const perfumeIds = new Set(rows.map((row) => row.perfume_id));
  if (perfumeIds.size !== rows.length) return false;

  return rows.every(
    (row) =>
      row.status === "ON_SALE" &&
      Number.isInteger(row.quantity) &&
      row.quantity > 0 &&
      row.quantity <= row.stock,
  );
}
