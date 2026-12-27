"use client";
// 전체 상품 목록과 검색 결과의 오리지널/듀프 구분, 향조 버튼, 정렬. 여러 향조를 고르면 하나라도 맞는 향수를 보여 준다.
// 선택값은 URL 쿼리(?kind=dupe&family=우디&family=그린&sort=...)에 두고, 조건을 바꾸면 page는 1로 돌아간다

import Form from "next/form";
import Link from "next/link";
import { useRef } from "react";
import type { PerfumeKind } from "@/lib/types";
import { SCENT_FAMILIES } from "@/lib/validators";
import styles from "./Catalog.module.css";

const LAYERS = [
  { key: "top", label: "탑 노트" },
  { key: "middle", label: "미들 노트" },
  { key: "base", label: "베이스 노트" },
] as const;

const KINDS: { value?: PerfumeKind; label: string }[] = [
  { label: "모두" },
  { value: "original", label: "오리지널" },
  { value: "dupe", label: "듀프" },
];

const SORTS = [
  { value: "latest", label: "최신순" },
  { value: "price_asc", label: "낮은 가격순" },
  { value: "price_desc", label: "높은 가격순" },
  { value: "popular", label: "인기순" },
];

type Selected = Record<"families" | (typeof LAYERS)[number]["key"], string[]> & {
  sort: string;
  /** 브랜드별 목록에서만: 조건을 바꿔도 유지할 브랜드 번호 */
  brand?: number;
  /** 오리지널만 또는 듀프만. 없으면 모두 */
  kind?: PerfumeKind;
};

export default function CatalogFilter({ selected, keyword }: {
  selected: Selected;
  /** 검색 화면에서만: 조건을 바꿔도 유지할 검색어 */
  keyword?: string;
}) {
  const action = keyword === undefined ? "/products" : "/search";
  const form = useRef<HTMLFormElement>(null);
  const { families, sort, brand, kind } = selected;
  // 노트는 상품 상세의 노트 링크로만 들어온다. 여기서는 보여 주고 풀 수만 있다
  const notes = LAYERS.flatMap(({ key, label }) =>
    selected[key].map((note) => ({ key, label, note })),
  );

  // 정렬을 뺀 조건들. 링크와 정렬 폼이 같이 쓴다
  const conditions = (nextFamilies: string[], nextNotes: typeof notes, nextKind: PerfumeKind | null = kind ?? null) => [
    ...(keyword ? [["q", keyword]] : []),
    ...(brand ? [["brand", String(brand)]] : []),
    ...(nextKind ? [["kind", nextKind]] : []),
    ...nextFamilies.map((family) => ["family", family]),
    ...nextNotes.map(({ key, note }) => [key, note]),
  ];

  const hrefFor = (nextFamilies: string[], nextNotes = notes) =>
    toHref(conditions(nextFamilies, nextNotes));

  function toHref(entries: string[][]) {
    const params = new URLSearchParams(entries);
    if (sort !== "latest") params.set("sort", sort);
    const query = params.toString();
    return query ? `${action}?${query}` : action;
  }

  return (
    <>
      <nav className={styles.kinds} aria-label="오리지널과 듀프 구분">
        {KINDS.map(({ value, label }) => (
          <Link
            key={label}
            href={toHref(conditions(families, notes, value ?? null))}
            aria-current={value === kind ? "true" : undefined}
          >
            {label}
          </Link>
        ))}
      </nav>

      <nav className={styles.families} aria-label="향조 필터">
        <Link
          href={hrefFor([])}
          className={styles.pill}
          aria-current={families.length === 0 ? "true" : undefined}
        >
          전체
        </Link>
        {SCENT_FAMILIES.map((family) => {
          const on = families.includes(family);
          return (
            <Link
              key={family}
              href={hrefFor(on ? families.filter((f) => f !== family) : [...families, family])}
              className={styles.pill}
              aria-current={on ? "true" : undefined}
            >
              {family}
            </Link>
          );
        })}
      </nav>

      <Form ref={form} action={action} aria-label="정렬" className={styles.sort}>
        {conditions(families, notes).map(([name, value]) => (
          <input key={name + value} type="hidden" name={name} value={value} />
        ))}
        <label>
          {/* key: 뒤로 가기 등으로 주소의 정렬이 바뀌면 선택값도 맞춘다 */}
          <select
            key={sort}
            name="sort"
            aria-label="상품 정렬"
            defaultValue={sort}
            onChange={() => form.current?.requestSubmit()}
          >
            {SORTS.map(({ value, label }) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
          <Icon d="m5 9 7 7 7-7" size={16} />
        </label>
      </Form>

      {notes.length > 0 && (
        <ul className={styles.applied} aria-label="적용한 노트">
          {notes.map((item) => (
            <li key={item.key + item.note}>
              <Link
                href={hrefFor(families, notes.filter((other) => other !== item))}
                aria-label={`${item.label} ${item.note} 필터 해제`}
              >
                {item.note}
                <Icon d="M5 5l14 14M5 19 19 5" size={13} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function Icon({ d, size }: { d: string; size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}
