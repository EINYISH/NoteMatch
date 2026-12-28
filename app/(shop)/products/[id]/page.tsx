// 2.4 상세: 향 노트, 수량, 장바구니 담기

import ScentLoading from "@/components/ui/ScentLoading";
import LikeButton from "@/components/like/LikeButton";
import { blotterPhoto } from "@/components/perfume/blotter/photo";
import ProductStage from "@/components/perfume/detail/ProductStage";
import QuantityPicker from "@/components/perfume/QuantityPicker";
import { PerfumeTile } from "@/components/perfume/catalog/CatalogGrid";
import { getDupePool, getPerfumeDetail, type PerfumeDetail } from "@/lib/perfumes";
import { findOriginals, isDupe } from "@/lib/similarity";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import styles from "./detail.module.css";

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<ScentLoading label="향을 펼치는 중이에요" className={styles.loading} />}>
      <Detail params={params} />
    </Suspense>
  );
}

async function Detail({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id < 1) notFound();
  const perfume = await getPerfumeDetail(id);
  if (!perfume) notFound();

  const soldOut = perfume.status === "SOLD_OUT" || perfume.stock < 1;
  // key: 다른 상품으로 이동하면 고른 노트를 초기화한다
  return (
    <ProductStage
      key={perfume.id}
      perfume={perfume}
      cutout={blotterPhoto(perfume)}
      soldOut={soldOut}
    >
      <div className={styles.purchase}>
        <QuantityPicker
          perfumeId={perfume.id}
          price={perfume.price}
          volume={perfume.volume_ml}
          stock={perfume.stock}
          disabled={soldOut}
        />
        <LikeButton perfumeId={perfume.id} name={`${perfume.brand_name} ${perfume.name}`} variant="wide" />
        {/* 듀프인 향수에서는 또 다른 듀프를 찾지 않고 비슷한 오리지널을 보여 준다 */}
        {isDupe(perfume) ? (
          <Suspense>
            <Originals dupe={perfume} />
          </Suspense>
        ) : (
          <Link href={`/products/${perfume.id}/dupes`} className={styles.dupes}>
            비슷한 향의 듀프 찾기 →
          </Link>
        )}
      </div>
    </ProductStage>
  );
}

/** 누르면 그 오리지널과의 1:1 비교로 간다. 비슷한 오리지널이 없으면 아무것도 보여 주지 않는다 */
async function Originals({ dupe }: { dupe: PerfumeDetail }) {
  const originals = findOriginals(dupe, await getDupePool());
  if (originals.length === 0) return null;

  return (
    <section className={styles.originals}>
      <h2>이 향과 비슷한 오리지널</h2>
      <ul>
        {originals.map(({ perfume, score }) => (
          <li key={perfume.id}>
            <Link href={`/products/${perfume.id}/dupes/${dupe.id}`}>
              <PerfumeTile perfume={perfume} />
              <span className={styles.originalInfo}>
                <small>{perfume.brand_name}</small>
                <strong>{perfume.name}</strong>
                <span>{perfume.price.toLocaleString("ko-KR")}원</span>
              </span>
              <span className={styles.score}>유사도 {Math.round(score)}%</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
