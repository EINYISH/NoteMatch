// 2.2 목록 + 노트 필터

import CatalogFilter from "@/components/perfume/catalog/CatalogFilter";
import CatalogGrid from "@/components/perfume/catalog/CatalogGrid";
import styles from "@/components/perfume/catalog/Catalog.module.css";
import EmptyState from "@/components/ui/EmptyState";
import Pagination from "@/components/ui/Pagination";
import { getNoteOptions, getPerfumeList, PAGE_SIZE } from "@/lib/perfumes";
import { Suspense } from "react";

type SP = Record<string, string | string[] | undefined>;
const arr = (v: SP[string]) =>
  v === undefined ? [] : Array.isArray(v) ? v : [v];

export default function Page({ searchParams }: { searchParams: Promise<SP> }) {
  return (
    <div className={styles.catalog}>
      <Suspense fallback={<p className="text-gray-600">불러오는 중...</p>}>
        <ProductList searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function ProductList({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const sort =
    (["latest", "price_asc", "price_desc", "popular"] as const).find(
      (s) => s === sp.sort,
    ) ?? "latest";
  const filter = {
    top: arr(sp.top).sort(),
    middle: arr(sp.middle).sort(),
    base: arr(sp.base).sort(),
    sort,
    page: Math.max(1, Number(sp.page) || 1),
  };
  const [{ perfumes, total }, notes] = await Promise.all([
    getPerfumeList(filter),
    getNoteOptions(),
  ]);

  return (
    <>
      <div className={styles.head}>
        <div className={styles.headline}>
          <h1>전체 향수</h1>
          <span>{total}</span>
        </div>
        {/* key: 주소가 바뀌면 이전 체크 상태를 버린다 */}
        <CatalogFilter key={JSON.stringify(filter)} notes={notes} selected={filter} />
      </div>
      {perfumes.length > 0 ? (
        <CatalogGrid perfumes={perfumes} />
      ) : (
        <EmptyState
          title="조건에 맞는 향수가 없어요"
          action={{ href: "/products", label: "전체 향수 보기" }}
        />
      )}
      <Pagination
        currentPage={filter.page}
        totalPages={Math.ceil(total / PAGE_SIZE)}
        basePath="/products"
        searchParams={sp}
      />
    </>
  );
}
