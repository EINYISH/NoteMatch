// 6.1 공통 헤더: 로고 · 메뉴 · 검색 · 장바구니 · 로그인 상태별 버튼
import Link from "next/link";
import Form from "next/form";

export type HeaderUser = {
  name: string;
};

type HeaderProps = {
  /** 로그인한 사용자. 비로그인이면 null */
  user?: HeaderUser | null;
  /** 장바구니에 담긴 상품 개수 */
  cartCount?: number;
  /** 로그아웃 서버 액션 (lib/actions/auth.ts 에서 넘겨줌) */
  logoutAction?: () => Promise<void>;
};

const NAV_ITEMS = [
  { href: "/products", label: "전체 상품" },
  { href: "/menu/category", label: "카테고리" },
  { href: "/menu/brand", label: "브랜드" },
];

const buttonClass =
  "inline-flex min-h-11 items-center justify-center whitespace-nowrap rounded border border-gray-400 bg-white px-4 text-[15px] text-gray-800 hover:bg-gray-100";

export default function Header({
  user = null,
  cartCount = 0,
  logoutAction,
}: HeaderProps) {
  const isLoggedIn = user !== null;

  return (
    <header className="border-b border-gray-300 bg-white">
      <div className="mx-auto flex max-w-[1200px] flex-wrap items-center gap-6 px-10 py-4">
        {/* 로고 */}
        <Link href="/" className="text-lg font-bold text-gray-900">
          NoteMatch
        </Link>

        {/* 메뉴 */}
        <nav aria-label="주요 메뉴" className="flex gap-4 text-[15px]">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="text-gray-800 hover:text-black hover:underline"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        {/* 검색: /search?q=키워드 로 이동 */}
        <Form
          action="/search"
          role="search"
          className="flex min-w-[260px] flex-1 gap-2"
        >
          <input
            type="search"
            name="q"
            placeholder="검색어 입력"
            aria-label="검색어"
            className="h-11 w-full rounded border border-gray-400 bg-white px-3 text-[15px] text-gray-800"
          />
          <button type="submit" className={buttonClass}>
            검색
          </button>
        </Form>

        {/* 장바구니 + 로그인 상태별 버튼 */}
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/cart" className={`${buttonClass} gap-2`}>
            장바구니
            {cartCount > 0 && (
              <span
                aria-label={`담긴 상품 ${cartCount}개`}
                className="inline-flex min-w-5 items-center justify-center rounded-full bg-gray-700 px-1.5 text-xs font-bold text-white"
              >
                {cartCount > 99 ? "99+" : cartCount}
              </span>
            )}
          </Link>

          {isLoggedIn ? (
            <>
              <Link href="/mypage" className={buttonClass}>
                내 정보
              </Link>
              <form action={logoutAction}>
                <button type="submit" className={buttonClass}>
                  로그아웃
                </button>
              </form>
            </>
          ) : (
            <>
              <Link href="/login" className={buttonClass}>
                로그인
              </Link>
              <Link href="/signup" className={buttonClass}>
                회원가입
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
