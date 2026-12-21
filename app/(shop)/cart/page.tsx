import { Suspense } from "react";
import { redirect } from "next/navigation";
import Cart from "@/components/cart/Cart";
import { getCartItems } from "@/lib/cart";

async function MemberCart() {
  const rows = await getCartItems();
  if (rows === null) redirect("/login?redirect=/cart");
  return <Cart rows={rows} />;
}

export default function Page() {
  return (
    <div className="mx-auto max-w-[1200px] px-5 py-10 sm:px-10">
      <h1 className="mb-6 text-2xl font-bold">장바구니</h1>
      <Suspense fallback={<p role="status">장바구니를 불러오는 중입니다.</p>}>
        <MemberCart />
      </Suspense>
    </div>
  );
}
