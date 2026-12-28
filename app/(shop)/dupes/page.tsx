// 듀프 찾기: 헤더 메뉴에서 들어와 기준 향수를 고르는 화면. 고르면 그 향수의 듀프 목록으로 간다

import ScentLoading from "@/components/ui/ScentLoading";
import OriginList from "@/components/dupe/OriginList";
import styles from "@/components/dupe/Dupe.module.css";
import catalog from "@/components/perfume/catalog/Catalog.module.css";
import { getDupePool } from "@/lib/perfumes";
import { SCENT_FAMILIES } from "@/lib/validators";
import { Suspense } from "react";

type SP = Record<string, string | string[] | undefined>;
const arr = (v: SP[string]) => (v === undefined ? [] : [v].flat());

export default function Page({ searchParams }: { searchParams: Promise<SP> }) {
  return (
    <div className={catalog.catalog}>
      <div className={catalog.head}>
        <div className={catalog.headline}>
          <h1>어떤 향수의 듀프를 찾을까요?</h1>
        </div>
        <p className={styles.guide}>향수를 고르면 노트가 비슷하고 용량당 가격이 더 낮은 듀프를 보여 드려요.</p>
      </div>
      <Suspense fallback={<ScentLoading label="향수를 불러오는 중이에요" />}>
        <Origins searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Origins({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const filter = {
    families: SCENT_FAMILIES.filter((f) => arr(sp.family).includes(f)),
    brand: arr(sp.brand)[0],
    sort: (["score", "price_asc", "price_desc"] as const).find((s) => s === sp.sort) ?? "score",
  };
  return <OriginList all={await getDupePool()} filter={filter} />;
}
