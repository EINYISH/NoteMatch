"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import styles from "./mypage.module.css";

export default function MypageNav() {
  const pathname = usePathname();
  const isOrders = pathname.startsWith("/mypage/orders");
  const isTaste = pathname.startsWith("/mypage/taste");

  return (
    <nav aria-label="마이페이지 메뉴" className={styles.tabs}>
      <Link href="/mypage/myinfo" aria-current={!isOrders && !isTaste ? "page" : undefined}>
        회원정보
      </Link>

      <Link href="/mypage/taste" aria-current={isTaste ? "page" : undefined}>
        내 취향
      </Link>

      <Link href="/mypage/orders" aria-current={isOrders ? "page" : undefined}>
        주문내역
      </Link>
    </nav>
  );
}
