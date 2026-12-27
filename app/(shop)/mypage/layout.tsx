import { Suspense } from "react";
import type { ReactNode } from "react";
import shop from "@/components/ui/Shop.module.css";
import MypageNav from "./MypageNav";

export default function MypageLayout({ children }: { children: ReactNode }) {
  return (
    <div className={`${shop.page} ${shop.medium}`}>
      <h1 className={shop.title}>마이페이지</h1>

      <Suspense fallback={<p>메뉴를 불러오는 중...</p>}>
        <MypageNav />
      </Suspense>

      {children}
    </div>
  );
}
