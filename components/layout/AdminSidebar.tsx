// 관리자 공통 사이드바: 메뉴 · 쇼핑몰로 돌아가기 · 로그아웃
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { logout } from "@/lib/actions/auth";

const MENU = [
  { href: "/admin", label: "대시보드" },
  { href: "/admin/products", label: "상품 관리" },
  { href: "/admin/notes", label: "향수 노트" },
  { href: "/admin/orders", label: "주문 관리" },
  { href: "/admin/members", label: "회원 관리" },
];

const itemClass = "block w-full rounded px-4 py-3 text-left hover:bg-gray-200";

/** 등록·수정·상세 같은 하위 화면에서도 상위 메뉴를 표시한다. /admin 은 모든 경로의 앞부분이라 정확히 같을 때만. */
function isActive(pathname: string, href: string) {
  return (
    pathname === href || (href !== "/admin" && pathname.startsWith(`${href}/`))
  );
}

export default function AdminSidebar() {
  const pathname = usePathname();

  return (
    <aside className="flex shrink-0 flex-col gap-1.5 border-b border-gray-300 bg-gray-100 px-4 py-6 text-gray-900 md:w-[221px] md:border-b-0 md:border-r">
      <span className="px-4 pb-4 text-[17px] font-bold">NoteMatch 관리자</span>

      <nav aria-label="관리자 메뉴" className="flex flex-col gap-1">
        {MENU.map(({ href, label }) => {
          const active = isActive(pathname, href);
          return (
            <Link
              key={href}
              href={href}
              aria-current={
                pathname === href ? "page" : active ? "true" : undefined
              }
              className={`${itemClass} ${active ? "bg-gray-200 font-bold" : ""}`}
            >
              {label}
            </Link>
          );
        })}
      </nav>

      <div className="mt-6 flex flex-col gap-1 border-t border-gray-300 pt-6 md:mt-auto">
        <Link href="/" className={itemClass}>
          쇼핑몰로 돌아가기
        </Link>
        <form action={logout}>
          <button type="submit" className={`${itemClass} cursor-pointer`}>
            로그아웃
          </button>
        </form>
      </div>
    </aside>
  );
}
