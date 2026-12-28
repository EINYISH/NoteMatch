// 관리자 공통 사이드바: 메뉴 · 쇼핑몰로 돌아가기 · 로그아웃
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import styles from "@/components/admin/Admin.module.css";
import AdminIcon from "@/components/admin/AdminIcon";
import { logout } from "@/lib/actions/auth";

const MENU = [
  { href: "/admin", label: "대시보드", icon: "grid" },
  { href: "/admin/products", label: "상품 관리", icon: "perfume" },
  { href: "/admin/notes", label: "향수 노트", icon: "leaf" },
  { href: "/admin/orders", label: "주문 관리", icon: "cart" },
  { href: "/admin/members", label: "회원 관리", icon: "users" },
] as const;

/** 등록·수정·상세 같은 하위 화면에서도 상위 메뉴를 표시한다. /admin 은 모든 경로의 앞부분이라 정확히 같을 때만. */
function isActive(pathname: string, href: string) {
  return (
    pathname === href || (href !== "/admin" && pathname.startsWith(`${href}/`))
  );
}

export default function AdminSidebar() {
  const pathname = usePathname();

  return (
    <aside className={styles.side}>
      <div className={styles.sideInner}>
        <div className={styles.logo}>
          NoteMatch<span>관리자</span>
        </div>

        <nav aria-label="관리자 메뉴" className={styles.menu}>
          {MENU.map(({ href, label, icon }) => (
            <Link
              key={href}
              href={href}
              aria-current={
                pathname === href ? "page" : isActive(pathname, href) ? "true" : undefined
              }
              className={styles.item}
            >
              <AdminIcon name={icon} />
              {label}
            </Link>
          ))}
        </nav>

        <div className={styles.low}>
          <Link href="/" className={styles.item}>
            <AdminIcon name="store" />
            쇼핑몰 보기
          </Link>
          <form action={logout}>
            <button type="submit" className={styles.item}>
              <AdminIcon name="out" />
              로그아웃
            </button>
          </form>
        </div>
      </div>
    </aside>
  );
}
