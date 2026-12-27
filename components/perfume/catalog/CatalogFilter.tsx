"use client";
// 전체 상품 목록과 검색 결과의 정렬, 노트 필터. 노트는 시안처럼 대화상자에서 고른다.
// GET 폼이라 선택값이 URL 쿼리(?top=A&base=B&sort=...)로 들어가고, 다시 제출하면 page는 1로 돌아간다

import Form from "next/form";
import Link from "next/link";
import { useRef } from "react";
import styles from "./Catalog.module.css";

const LAYERS = [
  { key: "top", label: "탑 노트" },
  { key: "middle", label: "미들 노트" },
  { key: "base", label: "베이스 노트" },
] as const;

const SORTS = [
  { value: "latest", label: "최신순" },
  { value: "price_asc", label: "낮은 가격순" },
  { value: "price_desc", label: "높은 가격순" },
  { value: "popular", label: "인기순" },
];

type Notes = Record<(typeof LAYERS)[number]["key"], string[]>;

export default function CatalogFilter({ notes, selected, keyword }: {
  notes: Notes;
  selected: Notes & { sort: string };
  /** 검색 화면에서만: 필터를 적용하거나 초기화해도 유지할 검색어 */
  keyword?: string;
}) {
  const action = keyword === undefined ? "/products" : "/search";
  const resetHref = keyword ? `${action}?${new URLSearchParams({ q: keyword })}` : action;
  const form = useRef<HTMLFormElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const applied = LAYERS.flatMap(({ key, label }) =>
    selected[key].map((note) => ({ key, label, note })),
  );

  // 칩을 누르면 그 노트만 뺀 주소로 이동한다
  function hrefWithout(key: string, note: string) {
    const params = new URLSearchParams(keyword ? { q: keyword } : undefined);
    for (const item of applied) {
      if (item.key !== key || item.note !== note) params.append(item.key, item.note);
    }
    if (selected.sort !== "latest") params.set("sort", selected.sort);
    const query = params.toString();
    return query ? `${action}?${query}` : action;
  }

  return (
    <>
      <Form ref={form} action={action} aria-label="정렬과 노트 필터" className={styles.sort}>
        {keyword && <input type="hidden" name="q" value={keyword} />}
        <button type="button" onClick={() => dialog.current?.showModal()}>
          <Icon d="M2 7h4m4 0h12M2 17h12m4 0h4M10.3 7a2.3 2.3 0 1 1-4.6 0 2.3 2.3 0 0 1 4.6 0ZM18.3 17a2.3 2.3 0 1 1-4.6 0 2.3 2.3 0 0 1 4.6 0Z" />
          노트 필터{applied.length > 0 && ` ${applied.length}`}
        </button>
        <i aria-hidden="true" />
        <label>
          <select
            name="sort"
            aria-label="상품 정렬"
            defaultValue={selected.sort}
            onChange={() => form.current?.requestSubmit()}
          >
            {SORTS.map(({ value, label }) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
          <Icon d="m5 9 7 7 7-7" size={16} />
        </label>

        <dialog
          ref={dialog}
          className={styles.dialog}
          aria-labelledby="note-filter-title"
          // 적용하지 않고 닫으면 고르던 노트를 되돌린다
          onClose={(e) => {
            if (e.currentTarget.returnValue !== "apply") form.current?.reset();
            e.currentTarget.returnValue = "";
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) e.currentTarget.close();
          }}
        >
          <div className={styles.sheet}>
            <div className={styles.sheetHead}>
              <h2 id="note-filter-title">노트 필터</h2>
              <button type="button" aria-label="닫기" onClick={() => dialog.current?.close()}>
                <Icon d="M5 5l14 14M5 19 19 5" />
              </button>
            </div>
            <p>선택한 노트가 모두 들어간 향수를 보여드려요.</p>
            <div className={styles.options}>
              {LAYERS.map(({ key, label }) => (
                <fieldset key={key}>
                  <legend>{label}</legend>
                  {notes[key].length === 0 && <p>등록된 노트가 없어요.</p>}
                  {notes[key].map((note) => (
                    <label key={note} className={styles.pill}>
                      <input
                        type="checkbox"
                        name={key}
                        value={note}
                        defaultChecked={selected[key].includes(note)}
                      />
                      {note}
                    </label>
                  ))}
                </fieldset>
              ))}
            </div>
            <div className={styles.sheetFoot}>
              <Link href={resetHref} onClick={() => dialog.current?.close()}>초기화</Link>
              <button type="submit" onClick={() => dialog.current?.close("apply")}>
                적용하기
              </button>
            </div>
          </div>
        </dialog>
      </Form>

      {applied.length > 0 && (
        <ul className={styles.applied} aria-label="적용한 노트">
          {applied.map(({ key, label, note }) => (
            <li key={key + note}>
              <Link href={hrefWithout(key, note)} aria-label={`${label} ${note} 필터 해제`}>
                {note}
                <Icon d="M5 5l14 14M5 19 19 5" size={13} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function Icon({ d, size = 18 }: { d: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}
