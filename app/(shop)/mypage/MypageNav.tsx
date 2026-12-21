"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function MypageNav() {
  const pathname = usePathname();
  const isOrders = pathname.startsWith("/mypage/orders");

  return (
    <nav className="mb-8 flex w-40 flex-col gap-1">
      <Link
        href="/mypage/myinfo"
        className={`rounded px-3 py-2 ${!isOrders ? "bg-gray-200 font-bold" : ""}`}
      >
        회원정보
      </Link>

      <Link
        href="/mypage/orders"
        className={`rounded px-3 py-2 ${isOrders ? "bg-gray-200 font-bold" : ""}`}
      >
        주문내역
      </Link>
    </nav>
  );
}
