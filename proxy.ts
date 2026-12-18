// 로그인, 관리자 가드
// proxy.ts (프로젝트 루트)
import { NextResponse, type NextRequest } from "next/server";

// 로그인해야 들어갈 수 있는 경로 (AUTH-05)
const MEMBER_PATHS = ["/cart", "/order", "/mypage"];

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // TODO: 로그인 방식이 정해지면 실제 로그인 정보로 바꾸기
  const isLoggedIn = false;
  const isAdmin = false;

  // 비로그인 사용자가 회원 전용 페이지에 오면 로그인으로 (AUTH-05)
  if (MEMBER_PATHS.some((p) => pathname.startsWith(p)) && !isLoggedIn) {
    const url = new URL("/login", request.url);
    url.searchParams.set("redirect", pathname);
    return NextResponse.redirect(url);
  }

  // /admin 은 관리자만 (ADM-02, ADM-03)
  if (pathname.startsWith("/admin") && pathname !== "/admin/login") {
    if (!isLoggedIn)
      return NextResponse.redirect(new URL("/admin/login", request.url));
    if (!isAdmin) return NextResponse.redirect(new URL("/", request.url));
  }

  return NextResponse.next();
}

// 가드가 필요한 경로에서만 실행
export const config = {
  matcher: ["/cart/:path*", "/order/:path*", "/mypage/:path*", "/admin/:path*"],
};
