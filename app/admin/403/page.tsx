// 7.3 접근 차단: 관리자가 아닌 회원이 /admin 에 들어오면 보여 준다
import type { Metadata } from "next";
import { LinkButton } from "@/components/ui/Button";

export const metadata: Metadata = { title: "접근 권한 없음" };

export default function Page() {
  return (
    <main className="flex flex-1 flex-col items-center gap-4 px-6 py-[120px] text-center">
      <span className="text-5xl font-bold text-gray-500">403</span>
      <h1 className="text-[26px] font-bold">접근 권한이 없습니다</h1>
      <p className="text-[15px] text-gray-600">
        관리자만 볼 수 있는 페이지입니다.
      </p>
      <LinkButton href="/" variant="primary">
        사용자 메인으로
      </LinkButton>
    </main>
  );
}
