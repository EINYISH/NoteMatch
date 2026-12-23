import { requireAdmin } from "@/lib/auth";
import { Suspense, type ReactNode } from "react";

async function AdminGuard({ children }: { children: ReactNode }) {
  await requireAdmin();
  return children;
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
