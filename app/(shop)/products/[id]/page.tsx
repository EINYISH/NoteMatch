// 2.4 상세: 노트 구성, 수량, 장바구니 담기

import { blotterPhoto } from "@/components/perfume/blotter/photo";
import ProductStage from "@/components/perfume/detail/ProductStage";
import NotePyramid from "@/components/perfume/NotePyramid";
import QuantityPicker from "@/components/perfume/QuantityPicker";
import { getPerfumeDetail } from "@/lib/perfumes";
import { isDupe } from "@/lib/similarity";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import styles from "./detail.module.css";

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<p className="px-10 py-10 text-gray-600">불러오는 중...</p>}>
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
  return (
    <>
      {/* key: 다른 상품으로 이동하면 고른 노트를 초기화한다 */}
      <ProductStage
        key={perfume.id}
        perfume={perfume}
        cutout={blotterPhoto(perfume)}
        soldOut={soldOut}
      >
        <div className={styles.purchase}>
          <p className={styles.stock}>
            {soldOut ? "품절" : `재고 ${perfume.stock}개`}
          </p>
          <QuantityPicker
            perfumeId={perfume.id}
            stock={perfume.stock}
            disabled={soldOut}
          />
          {/* 듀프인 향수에서는 또 다른 듀프를 찾지 않는다 */}
          {!isDupe(perfume) && (
            <Link href={`/products/${perfume.id}/dupes`} className={styles.dupes}>
              비슷한 향의 듀프 찾기 →
            </Link>
          )}
        </div>
      </ProductStage>
      <div className={styles.notes}>
        <NotePyramid
          top={perfume.top_notes}
          middle={perfume.middle_notes}
          base={perfume.base_notes}
        />
      </div>
    </>
  );
}
