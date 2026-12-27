"use client";
// 헤더 메뉴
import Link from "next/link";
import { usePathname } from "next/navigation";
import styles from "./Header.module.css";

const NAV_ITEMS = [
  { href: "/products", label: "향수 목록" },
  { href: "/products", label: "듀프 찾기" },
];

export function NavList({ pathname }: { pathname?: string }) {
  // 두 메뉴의 주소가 아직 같아서 듀프 화면인지로 나눈다
  const current = pathname?.startsWith("/products")
    ? pathname.includes("/dupes") ? "듀프 찾기" : "향수 목록"
    : null;
  return (
    <nav aria-label="주요 메뉴" className={styles.nav}>
      {NAV_ITEMS.map(({ href, label }) => (
        <Link key={label} href={href} aria-current={label === current ? "page" : undefined}>
          {label}
        </Link>
      ))}
    </nav>
  );
}

export default function NavLinks() {
  return <NavList pathname={usePathname()} />;
}
