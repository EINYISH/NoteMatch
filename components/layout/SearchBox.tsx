// 헤더 검색창: /search?q=키워드 로 이동하고, 검색한 단어를 칸에 남긴다
"use client";

import Form from "next/form";
import { useSearchParams, usePathname } from "next/navigation";
import styles from "./Header.module.css";

export function SearchForm({ defaultValue = "" }: { defaultValue?: string }) {
  return (
    <Form
      action="/search"
      role="search"
      className={styles.search}
    >
      <button type="submit" aria-label="검색">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
          strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="10.6" cy="10.6" r="7.6" />
          <path d="m16.5 16.5 5 5" />
        </svg>
      </button>
      <input
        // 주소의 검색어가 바뀌면 칸을 새 값으로 다시 만든다
        key={defaultValue}
        type="search"
        name="q"
        defaultValue={defaultValue}
        placeholder="향수, 브랜드, 노트 검색"
        aria-label="검색어"
      />
    </Form>
  );
}

export default function SearchBox() {
  const pathname = usePathname();
  const q = useSearchParams().get("q") ?? "";
  return <SearchForm defaultValue={pathname === "/search" ? q : ""} />;
}
