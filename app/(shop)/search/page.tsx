// 2.3 검색 결과: /search?q=키워드
import ScentLoading from "@/components/ui/ScentLoading";
import CatalogFilter from "@/components/perfume/catalog/CatalogFilter";
import CatalogGrid from "@/components/perfume/catalog/CatalogGrid";
import styles from "@/components/perfume/catalog/Catalog.module.css";
import EmptyState from "@/components/ui/EmptyState";
import Pagination from "@/components/ui/Pagination";
import { getPerfumeList, PAGE_SIZE } from "@/lib/perfumes";
import { SCENT_FAMILIES } from "@/lib/validators";
import { Suspense } from "react";

type SP = Record<string, string | string[] | undefined>;
const arr = (v: SP[string]) =>
  v === undefined ? [] : Array.isArray(v) ? v : [v];

export default function Page({ searchParams }: { searchParams: Promise<SP> }) {
  return (
    <div className={styles.catalog}>
      <Suspense fallback={<ScentLoading label="향수를 찾는 중이에요" />}>
        <SearchResult searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function SearchResult({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const q = (arr(sp.q)[0] ?? "").trim();
  const sort =
    (["latest", "price_asc", "price_desc", "popular"] as const).find(
      (s) => s === sp.sort,
    ) ?? "latest";
  const filter = {
    q,
    kind: (["original", "dupe"] as const).find((k) => k === sp.kind),
    // 정해진 향조만, 항상 같은 순서로 받는다
    families: SCENT_FAMILIES.filter((f) => arr(sp.family).includes(f)),
    // 상품 상세의 노트 링크(?top=장미)로 들어온 조건
    top: arr(sp.top).sort(),
    middle: arr(sp.middle).sort(),
    base: arr(sp.base).sort(),
    sort,
    page: Math.max(1, Math.floor(Number(sp.page)) || 1),
  };
  const { perfumes, total } = await getPerfumeList(filter);

  const filtered =
    filter.kind !== undefined ||
    filter.families.length + filter.top.length + filter.middle.length + filter.base.length > 0;
  const empty = (
    <EmptyState
      title="찾는 향수가 없어요"
      description="다른 검색어로 찾아보거나 전체 목록에서 골라 보세요."
      action={{ href: "/products", label: "향수 목록 보기" }}
    />
  );

  return (
    <>
      <div className={styles.head}>
        <div className={styles.headline}>
          <h1>{q ? `‘${q}’ 검색 결과` : "전체 향수"}</h1>
          <span>{total}</span>
        </div>
        {/* 검색어만으로 0건이면 필터 없이 안내만. 필터 때문이면 필터를 남겨 풀 수 있게 한다 */}
        {(total > 0 || filtered) && (
          <CatalogFilter selected={filter} keyword={q} />
        )}
      </div>
      {total === 0 ? empty : <CatalogGrid perfumes={perfumes} />}
      <Pagination
        currentPage={filter.page}
        totalPages={Math.ceil(total / PAGE_SIZE)}
        basePath="/search"
        searchParams={sp}
      />
    </>
  );
}
