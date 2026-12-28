// 4.1 주문서 (/order · 회원만)
import ScentLoading from "@/components/ui/ScentLoading";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import OrderForm from "@/components/order/OrderFrom";
import { getCartItems } from "@/lib/cart";
import { pool } from "@/lib/db";
import { getUserId } from "@/lib/session";
import type { OrderLine, ShippingDefaults } from "./order-utils";

async function MemberOrder() {
  const userId = await getUserId();
  if (!userId) redirect("/login?next=/order");

  const rows = await getCartItems();
  if (rows === null) redirect("/login?next=/order");
  if (rows.length === 0) redirect("/cart");

  const lines: OrderLine[] = rows.map((r) => ({
    cartItemId: r.id,
    perfumeId: r.perfume_id,
    name: r.name,
    brandName: r.brand_name,
    volumeMl: r.volume_ml,
    imageUrl: r.image_url,
    price: r.price,
    quantity: r.quantity,
    stock: r.stock,
    status: r.status,
  }));

  const {
    rows: [profile],
  } = await pool.query<{
    name?: string | null;
    nickname?: string | null;
    phone?: string | null;
    address?: string | null;
  }>(`SELECT * FROM profiles WHERE id = $1 AND deleted_at IS NULL`, [userId]);

  const defaults: ShippingDefaults = {
    name: profile?.name ?? profile?.nickname ?? "",
    phone: profile?.phone ?? "",
    address: profile?.address ?? "",
  };

  return <OrderForm lines={lines} defaults={defaults} />;
}

export default function Page() {
  return (
    <div className="mx-auto w-full max-w-[1200px] px-5 pb-12 pt-8 sm:px-10">
      <h1 className="text-[26px] font-bold">주문서</h1>
      <Suspense fallback={<ScentLoading label="주문서를 준비하는 중이에요" />}>
        <MemberOrder />
      </Suspense>
    </div>
  );
}
