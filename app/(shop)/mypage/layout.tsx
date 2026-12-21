import { Suspense } from "react";
import type { ReactNode } from "react";
import MypageNav from "./MypageNav";

export default function MypageLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen w-full bg-white text-black">
      <div className="mx-auto w-full max-w-2xl px-6 py-10">
        <h1 className="mb-4 text-xl font-bold">마이페이지</h1>

        <Suspense fallback={<p>메뉴를 불러오는 중...</p>}>
          <MypageNav />
        </Suspense>

        {/* <nav className="mb-8 flex w-40 flex-col gap-1">
          <Link
            href="/mypage/myinfo"
            className="rounded px-3 py-2 hover: bg-gray-200"
          >
            회원정보
          </Link>
          <Link
            href="/mypage/orders"
            className="rounded px-3 py-2 hover:bg-gray-200"
          >
            주문 내역
          </Link>
        </nav> */}

        {children}
      </div>
    </div>
  );
}
