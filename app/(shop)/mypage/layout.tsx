import styles from "./mypage.module.css";
import { Suspense } from "react";
import type { ReactNode } from "react";
import shop from "@/components/ui/Shop.module.css";
import MypageNav from "./MypageNav";

export default function MypageLayout({ children }: { children: ReactNode }) {
  return (
    <div className={`${shop.page} ${shop.medium}`}>
      <h1 className={shop.title}>마이페이지</h1>

      <Suspense fallback={<div aria-hidden="true" className={styles.tabs}><a>회원정보</a><a>내 취향</a><a>주문내역</a></div>}>
        <MypageNav />
      </Suspense>

      {children}
    </div>
  );
}
