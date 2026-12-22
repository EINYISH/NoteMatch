// 헤더 검색창: /search?q=키워드 로 이동하고, 검색한 단어를 칸에 남긴다
"use client";

import Form from "next/form";
import { useSearchParams, usePathname } from "next/navigation";

export function SearchForm({ defaultValue = "" }: { defaultValue?: string }) {
  return (
    <Form
      action="/search"
      role="search"
      className="flex min-w-[260px] flex-1 gap-2"
    >
      <input
        // 주소의 검색어가 바뀌면 칸을 새 값으로 다시 만든다
        key={defaultValue}
        type="search"
        name="q"
        defaultValue={defaultValue}
        placeholder="향수 · 노트 · 브랜드 검색"
        aria-label="검색어"
        className="h-11 w-full rounded border border-gray-400 bg-white px-3 text-[15px] text-gray-800"
      />
      <button
        type="submit"
        className="inline-flex min-h-11 items-center justify-center whitespace-nowrap rounded border border-gray-400 bg-white px-4 text-[15px] text-gray-800 hover:bg-gray-100"
      >
        검색
      </button>
    </Form>
  );
}

export default function SearchBox() {
  const pathname = usePathname();
  const q = useSearchParams().get("q") ?? "";
  return <SearchForm defaultValue={pathname === "/search" ? q : ""} />;
}
