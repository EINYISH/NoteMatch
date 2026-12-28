// 6.1 헤더 푸터, 로그인 상태별 버튼
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import LikesProvider from "@/components/like/LikesProvider";
import { getCurrentUser, isAdmin } from "@/lib/auth";
import { logout } from "@/lib/actions/auth";
import { getLikedIds } from "@/lib/likes";
import { cache, Suspense } from "react";

// 헤더와 좋아요가 함께 쓰므로 요청마다 한 번만 확인한다
const currentUser = cache(getCurrentUser);

async function likedIds() {
  const user = await currentUser();
  return user && getLikedIds(user.id);
}

async function HeaderwithUser() {
  const user = await currentUser();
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
      <main className="flex-1">
        <LikesProvider likes={likedIds()}>{children}</LikesProvider>
      </main>
      <Footer />
    </>
  );
}
