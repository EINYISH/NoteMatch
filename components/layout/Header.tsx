// 6.1 공통 헤더: 로고 · 메뉴 · 검색 · 장바구니 · 로그인 상태별 버튼
import Link from "next/link";
import { Suspense } from "react";
import NavLinks, { NavList } from "./NavLinks";
import SearchBox, { SearchForm } from "./SearchBox";
import styles from "./Header.module.css";

export type HeaderUser = {
  name: string;
  isAdmin?: boolean;
};

type HeaderProps = {
  /** 로그인한 사용자. 비로그인이면 null */
  user?: HeaderUser | null;
  /** 장바구니에 담긴 상품 개수 */
  cartCount?: number;
  /** 로그아웃 서버 액션 (lib/actions/auth.ts 에서 넘겨줌) */
  logoutAction?: () => Promise<void>;
};

export default function Header({
  user = null,
  cartCount = 0,
  logoutAction,
}: HeaderProps) {
  const isLoggedIn = user !== null;

  return (
    <header className={styles.header}>
      <div className={styles.bar}>
        {/* 로고 */}
        <Link href="/" className={styles.brandmark} aria-label="NoteMatch 홈">
          <svg viewBox="0 0 36 36" fill="none" stroke="currentColor" strokeWidth="2.35" aria-hidden="true">
            <ellipse cx="13" cy="18" rx="8.15" ry="15" transform="rotate(28 13 18)" />
            <ellipse cx="23" cy="18" rx="8.15" ry="15" transform="rotate(28 23 18)" />
          </svg>
          NoteMatch
        </Link>

        {/* 메뉴: 지금 보는 화면에 밑줄을 긋는다 */}
        <Suspense fallback={<NavList />}>
          <NavLinks />
        </Suspense>

        {/* 검색: /search?q=키워드 로 이동. 주소의 검색어를 칸에 남긴다 */}
        <Suspense fallback={<SearchForm />}>
          <SearchBox />
        </Suspense>

        {/* 로그인 상태별 버튼 + 장바구니 */}
        <div className={styles.tools}>
          {isLoggedIn ? (
            <>
              {user.isAdmin && <Link href="/admin">관리자 페이지</Link>}
              <Link href="/mypage/myinfo">내 정보</Link>
              <form action={logoutAction}>
                <button type="submit">로그아웃</button>
              </form>
            </>
          ) : (
            <>
              <Link href="/login">로그인</Link>
              <Link href="/signup">회원가입</Link>
            </>
          )}
          <Link href="/cart" aria-label="장바구니" className={styles.bag}>
            <svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor"
              strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M4 7.6h16l1 13.7H3L4 7.6Z" />
              <path d="M8.2 9V6a3.8 3.8 0 0 1 7.6 0v3" />
            </svg>
            {cartCount > 0 && (
              <span aria-label={`담긴 상품 ${cartCount}개`} className={styles.badge}>
                {cartCount > 99 ? "99+" : cartCount}
              </span>
            )}
          </Link>
        </div>
      </div>
    </header>
  );
}
