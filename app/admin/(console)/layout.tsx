import styles from "@/components/admin/Admin.module.css";
import type { Metadata } from "next";
import { ConsoleSkeleton } from "@/components/admin/AdminSkeleton";
import AdminSidebar from "@/components/layout/AdminSidebar";
import { requireAdmin } from "@/lib/auth";
import { Suspense, type ReactNode } from "react";

export const metadata: Metadata = { title: "관리자" };

// 레이아웃은 화면을 옮겨 다닐 때 다시 실행되지 않는다.
// 데이터를 읽거나 바꾸는 페이지 · 서버 액션도 각자 requireAdmin() 을 불러야 한다.
async function AdminGuard({ children }: { children: ReactNode }) {
  await requireAdmin();
  return (
    <div className={styles.console}>
      <AdminSidebar />
      <main className={styles.main}>
        <div className={styles.body}>{children}</div>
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
    <Suspense fallback={<ConsoleSkeleton />}>
      <AdminGuard>{children}</AdminGuard>
    </Suspense>
  );
}
