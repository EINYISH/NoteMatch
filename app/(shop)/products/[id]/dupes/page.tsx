// 듀프 목록: 듀프(판매가 기준) 중 노트가 비슷하고 1ml당 가격이 더 낮은 것

import ScentLoading from "@/components/ui/ScentLoading";
import { notePalette } from "@/components/perfume/blotter/notePalette";
import { PerfumeTile } from "@/components/perfume/catalog/CatalogGrid";
import catalog from "@/components/perfume/catalog/Catalog.module.css";
import DupeList from "@/components/dupe/DupeList";
import styles from "@/components/dupe/Dupe.module.css";
import EmptyState from "@/components/ui/EmptyState";
import { getDupePool } from "@/lib/perfumes";
import { findDupes, isDupe, unitPrice } from "@/lib/similarity";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense, type CSSProperties } from "react";

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <div className={catalog.catalog}>
      <Suspense fallback={<ScentLoading label="비슷한 향을 찾는 중이에요" />}>
        <Dupes params={params} />
      </Suspense>
    </div>
  );
}

async function Dupes({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const all = await getDupePool();
  const origin = all.find((perfume) => perfume.id === id);
  if (!origin) notFound();

  const dupes = findDupes(origin, all);
  const palette = notePalette({
    top: origin.top_notes,
    middle: origin.middle_notes,
    base: origin.base_notes,
  });
  const colors = palette && {
    "--tone": palette.tones[1], "--light": palette.light, "--deep": palette.deep,
  };

  return (
    <>
      <Link
        href={`/products/${origin.id}`}
        className={styles.origin}
        style={(colors ?? undefined) as CSSProperties | undefined}
      >
        <PerfumeTile perfume={origin} />
        <span className={styles.originInfo}>
          <span>기준 향수 · {origin.brand_name}</span>
          <strong>{origin.name}</strong>
          <span>
            {origin.price.toLocaleString("ko-KR")}원 · 10ml당{" "}
            {Math.round(unitPrice(origin) * 10).toLocaleString("ko-KR")}원
          </span>
        </span>
      </Link>

      <div className={catalog.head}>
        <div className={catalog.headline}>
          <h1>비슷한 향의 듀프</h1>
          <span>{dupes.length}</span>
        </div>
        {dupes.length > 0 && (
          <p className={styles.guide}>
            노트 구성이 비슷하고 용량당 가격이 더 낮은 향수예요. 노트로 계산한 값이라 실제 향은 다를 수 있어요.
          </p>
        )}
      </div>
      {dupes.length > 0 ? (
        <DupeList origin={origin} dupes={dupes} />
      ) : (
        <EmptyState
          title={isDupe(origin) ? "이 향수가 듀프 상품이에요" : "조건에 맞는 듀프가 없어요"}
          description={
            isDupe(origin)
              ? "듀프 찾기는 듀프가 아닌 향수에서 이용할 수 있어요."
              : "노트가 비슷하면서 용량당 가격이 더 낮은 듀프를 찾지 못했어요."
          }
          action={{ href: "/products", label: "전체 향수 보기" }}
        />
      )}
    </>
  );
}
