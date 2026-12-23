// 6.1 헤더 푸터, 로그인 상태별 버튼
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { getCurrentUser, isAdmin } from "@/lib/auth";
import { logout } from "@/lib/actions/auth";
import { Suspense } from "react";

async function HeaderwithUser() {
  const user = await getCurrentUser();
  return (
    <Header
      user={
        user
          ? { name: user.email ?? "회원", isAdmin: await isAdmin(user.id) }
          : null
      }
      logoutAction={logout}
    />
  );
}

export default function ShopLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <Suspense fallback={<Header />}>
        <HeaderwithUser />
      </Suspense>
      <main className="flex-1">{children}</main>
      <Footer />
    </>
  );
}
