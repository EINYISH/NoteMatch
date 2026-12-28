// 1:1 비교: 기준 향수와 고른 향수의 가격, 용량, 노트를 나란히 보여 준다

import ScentLoading from "@/components/ui/ScentLoading";
import CompareTable from "@/components/dupe/CompareTable";
import styles from "@/components/dupe/Dupe.module.css";
import catalog from "@/components/perfume/catalog/Catalog.module.css";
import { getDupePool } from "@/lib/perfumes";
import { comparePerfumes, isDupe } from "@/lib/similarity";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

type Params = Promise<{ id: string; dupeId: string }>;

export default function Page({ params }: { params: Params }) {
  return (
    <div className={catalog.catalog}>
      <Suspense fallback={<ScentLoading label="두 향을 비교하는 중이에요" />}>
        <Compare params={params} />
      </Suspense>
    </div>
  );
}

async function Compare({ params }: { params: Params }) {
  const { id, dupeId } = await params;
  const all = await getDupePool();
  const origin = all.find((perfume) => perfume.id === Number(id));
  const dupe = all.find((perfume) => perfume.id === Number(dupeId));
  // 듀프가 아닌 향수와 듀프를 견줄 때만 연다
  if (!origin || !dupe || isDupe(origin) || !isDupe(dupe)) notFound();

  return (
    <>
      <Link href={`/products/${origin.id}/dupes`} className={styles.back}>← 듀프 목록</Link>
      <div className={catalog.head}>
        <div className={catalog.headline}>
          <h1>노트 유사도 {Math.round(comparePerfumes(origin, dupe))}%</h1>
        </div>
        <p className={styles.guide}>
          두 향수의 전체 노트 중 겹치는 노트의 비율이에요. 색을 채운 노트가 서로 겹치고, 블랙 체리와
          체리처럼 비슷한 노트도 같은 노트로 봐요.
        </p>
      </div>
      <CompareTable origin={origin} dupe={dupe} />
    </>
  );
}
