// 6.1 헤더 푸터, 로그인 상태별 버튼
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";

export default function ShopLayout({ children }: LayoutProps<"/">) {
  // TODO: 로그인 기능(lib/auth.ts)이 만들어지면 user · cartCount · logoutAction 을 넘겨준다.
  // 쿠키를 읽는 값이라 Cache Components 에서는 <Suspense> 로 감싸야 한다.
  return (
    <>
      <Header />
      <main className="flex-1">{children}</main>
      <Footer />
    </>
  );
}
