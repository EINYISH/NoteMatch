// 2.2 목록 + 향조 필터. 헤더 브랜드 메뉴에서 고르면 그 브랜드만 (?brand=번호)

import ScentLoading from "@/components/ui/ScentLoading";
import CatalogFilter from "@/components/perfume/catalog/CatalogFilter";
import CatalogGrid from "@/components/perfume/catalog/CatalogGrid";
import styles from "@/components/perfume/catalog/Catalog.module.css";
import EmptyState from "@/components/ui/EmptyState";
import Pagination from "@/components/ui/Pagination";
import { getBrands, getPerfumeList, PAGE_SIZE } from "@/lib/perfumes";
import { SCENT_FAMILIES } from "@/lib/validators";
import { Suspense } from "react";

type SP = Record<string, string | string[] | undefined>;
const arr = (v: SP[string]) =>
  v === undefined ? [] : Array.isArray(v) ? v : [v];

export default function Page({ searchParams }: { searchParams: Promise<SP> }) {
  return (
    <div className={styles.catalog}>
      <Suspense fallback={<ScentLoading label="향수를 불러오는 중이에요" />}>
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
  // 없는 브랜드 번호면 전체 목록을 보여 준다
  const brand =
    sp.brand === undefined
      ? undefined
      : (await getBrands()).find(({ id }) => String(id) === arr(sp.brand)[0]);
  const filter = {
    brand: brand?.id,
    kind: (["original", "dupe"] as const).find((k) => k === sp.kind),
    // 정해진 향조만, 항상 같은 순서로 받는다
    families: SCENT_FAMILIES.filter((f) => arr(sp.family).includes(f)),
    // 상품 상세의 노트 링크(?top=장미)로 들어온 조건
    top: arr(sp.top).sort(),
    middle: arr(sp.middle).sort(),
    base: arr(sp.base).sort(),
    sort,
    page: Math.max(1, Number(sp.page) || 1),
  };
  const { perfumes, total } = await getPerfumeList(filter);

  return (
    <>
      <div className={styles.head}>
        <div className={styles.headline}>
          <h1>{brand?.name ?? "전체 향수"}</h1>
          <span>{total}</span>
        </div>
        <CatalogFilter selected={filter} />
      </div>
      {perfumes.length > 0 ? (
        <CatalogGrid perfumes={perfumes} />
      ) : (
        <EmptyState
          title="조건에 맞는 향수가 없어요"
          action={
            brand
              ? { href: `/products?brand=${brand.id}`, label: `${brand.name} 향수 모두 보기` }
              : { href: "/products", label: "전체 향수 보기" }
          }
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
