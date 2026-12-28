"use client";
// 헤더 메뉴
import Link from "next/link";
import { usePathname } from "next/navigation";
import styles from "./Header.module.css";

const NAV_ITEMS = [
  { href: "/exhibition", label: "기획전" },
  { href: "/products", label: "향수 목록" },
  { href: "/dupes", label: "듀프 찾기" },
  { href: "/quiz", label: "취향 테스트" },
];

export function NavList({ pathname }: { pathname?: string }) {
  // 듀프 목록과 비교 화면(/products/1/dupes)도 듀프 찾기로 본다
  const current = pathname?.includes("/dupes") ? "/dupes"
    : pathname?.startsWith("/products") ? "/products"
    : pathname?.startsWith("/exhibition") ? "/exhibition"
    : pathname?.startsWith("/quiz") ? "/quiz" : null;
  return (
    <nav aria-label="주요 메뉴" className={styles.nav}>
      {NAV_ITEMS.map(({ href, label }) => (
        <Link key={href} href={href} aria-current={href === current ? "page" : undefined}>
          {label}
        </Link>
      ))}
    </nav>
  );
}

export default function NavLinks() {
  return <NavList pathname={usePathname()} />;
}
