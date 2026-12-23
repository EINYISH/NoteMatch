import type { Metadata } from "next";
import AdminSidebar from "@/components/layout/AdminSidebar";
import { requireAdmin } from "@/lib/auth";
import { Suspense, type ReactNode } from "react";

export const metadata: Metadata = { title: "관리자" };

// 레이아웃은 화면을 옮겨 다닐 때 다시 실행되지 않는다.
// 데이터를 읽거나 바꾸는 페이지 · 서버 액션도 각자 requireAdmin() 을 불러야 한다.
async function AdminGuard({ children }: { children: ReactNode }) {
  await requireAdmin();
  return (
    <div className="flex flex-1 flex-col md:flex-row">
      <AdminSidebar />
      <main className="flex min-w-0 flex-1 flex-col gap-6 px-10 py-8">
        {children}
      </main>
    </div>
  );
}

export default async function AdminConsoleLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <Suspense fallback={<p role="status">권한을 확인하는 중입니다.</p>}>
      <AdminGuard>{children}</AdminGuard>
    </Suspense>
  );
}
