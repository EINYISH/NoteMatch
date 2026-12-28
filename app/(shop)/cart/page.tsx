import { Suspense } from "react";
import { redirect } from "next/navigation";
import Cart from "@/components/cart/Cart";
import shop from "@/components/ui/Shop.module.css";
import { getCartItems } from "@/lib/cart";

async function MemberCart() {
  const rows = await getCartItems();
  if (rows === null) redirect("/login?next=/cart");
  return <Cart rows={rows} />;
}

export default function Page() {
  return (
    <div className={shop.page}>
      <h1 className={shop.title}>장바구니</h1>
      <Suspense fallback={<p role="status">장바구니를 불러오는 중입니다.</p>}>
        <MemberCart />
      </Suspense>
    </div>
  );
}
