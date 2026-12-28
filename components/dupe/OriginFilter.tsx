"use client";
// 듀프 찾기 첫 화면의 향조 버튼, 브랜드, 정렬. 여러 향조를 고르면 하나라도 맞는 향수를 보여 준다.
// 선택값은 URL 쿼리(?family=우디&brand=딥티크&sort=price_asc)에 둔다

import Form from "next/form";
import Link from "next/link";
import { useRef } from "react";
import catalog from "@/components/perfume/catalog/Catalog.module.css";
import styles from "./Dupe.module.css";

export type OriginSort = "score" | "price_asc" | "price_desc";
export type OriginSelection = { families: string[]; brand?: string; sort: OriginSort };

const SORTS: { value: OriginSort; label: string }[] = [
  { value: "score", label: "유사도 높은순" },
  { value: "price_asc", label: "낮은 가격순" },
  { value: "price_desc", label: "높은 가격순" },
];

export default function OriginFilter({ selected, families, brands, count }: {
  selected: OriginSelection;
  /** 고를 수 있는 향조와 브랜드 */
  families: string[];
  brands: string[];
  /** 조건에 맞는 향수 개수 */
  count: number;
}) {
  const form = useRef<HTMLFormElement>(null);
  const { brand, sort } = selected;

  function hrefFor(nextFamilies: string[]) {
    const params = new URLSearchParams(nextFamilies.map((family) => ["family", family]));
    if (brand) params.set("brand", brand);
    if (sort !== "score") params.set("sort", sort);
    const query = params.toString();
    return query ? `/dupes?${query}` : "/dupes";
  }

  const submit = () => form.current?.requestSubmit();

  return (
    <div className={catalog.head}>
      <nav className={catalog.families} aria-label="향조 필터">
        <Link
          href={hrefFor([])}
          className={catalog.pill}
          aria-current={selected.families.length === 0 ? "true" : undefined}
        >
          전체
        </Link>
        {families.map((family) => {
          const on = selected.families.includes(family);
          return (
            <Link
              key={family}
              href={hrefFor(on ? selected.families.filter((f) => f !== family) : [...selected.families, family])}
              className={catalog.pill}
              aria-current={on ? "true" : undefined}
            >
              {family}
            </Link>
          );
        })}
      </nav>

      <Form ref={form} action="/dupes" aria-label="브랜드와 정렬" className={`${catalog.sort} ${styles.filters}`}>
        <span className={styles.count} role="status">향수 {count}개</span>
        {selected.families.map((family) => (
          <input key={family} type="hidden" name="family" value={family} />
        ))}
        <label>
          {/* key: 뒤로 가기 등으로 주소의 조건이 바뀌면 선택값도 맞춘다 */}
          <select key={brand ?? ""} name="brand" aria-label="브랜드" defaultValue={brand ?? ""} onChange={submit}>
            <option value="">모든 브랜드</option>
            {brands.map((name) => (
              <option key={name} value={name}>{name}</option>
            ))}
          </select>
          <Arrow />
        </label>
        <label>
          <select key={sort} name="sort" aria-label="정렬" defaultValue={sort} onChange={submit}>
            {SORTS.map(({ value, label }) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
          <Arrow />
        </label>
      </Form>
    </div>
  );
}

function Arrow() {
  return (
    <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m5 9 7 7 7-7" />
    </svg>
  );
}
