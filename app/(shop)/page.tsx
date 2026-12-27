// 2.1 메인 페이지

import { blotterPhoto } from "@/components/perfume/blotter/photo";
import catalog from "@/components/perfume/catalog/Catalog.module.css";
import CatalogGrid from "@/components/perfume/catalog/CatalogGrid";
import HomeHero from "@/components/perfume/HomeHero";
import EmptyState from "@/components/ui/EmptyState";
import Link from "next/link";
import { getNewPerfumes, getRecommendedPerfumes } from "@/lib/perfumes";
import type { PerfumeListItem } from "@/lib/types";
import { Suspense } from "react";
import styles from "./home.module.css";

/** 배너: 추천 향수(없으면 신상품) 중 투명 사진이 있는 첫 향수를 시향지로 보여 준다 */
async function Hero() {
  const [recommended, latest] = await Promise.all([getRecommendedPerfumes(), getNewPerfumes()]);
  const perfume = [...recommended, ...latest].find((p) => blotterPhoto(p));
  return <HomeHero perfume={perfume} cutout={perfume && blotterPhoto(perfume)} />;
}

function Perfumes({ perfumes }: { perfumes: PerfumeListItem[] }) {
  if (perfumes.length > 0) return <CatalogGrid perfumes={perfumes} />;
  return (
    <div className={styles.empty}>
      <EmptyState
        title="아직 등록된 향수가 없습니다."
        description="곧 새로운 향수가 들어올 예정입니다."
        action={{ href: "/products", label: "향수 목록 보기" }}
      />
    </div>
  );
}

/** 추천 향수: 관리자가 추천으로 고른 향수 4개 */
async function RecommendedSection() {
  return (
    <section>
      <div className={styles.title}>
        <h2>추천 향수</h2>
        <Link href="/products">더 보기 →</Link>
      </div>
      <Perfumes perfumes={await getRecommendedPerfumes()} />
    </section>
  );
}

/** 신상품: 등록일 최신순 4개 */
async function NewSection() {
  return (
    <section>
      <div className={styles.title}>
        <h2>신상품</h2>
      </div>
      <Perfumes perfumes={await getNewPerfumes()} />
    </section>
  );
}

export default function Home() {
  return (
    <>
      {/* DB를 읽는 구역은 Suspense 로 감싸서 따로 불러온다 (Cache Components) */}
      <Suspense fallback={<HomeHero />}>
        <Hero />
      </Suspense>

      <div className={`${catalog.catalog} ${styles.sections}`}>
        <section className={styles.quiz}>
          <div>
            <h2>어떤 향을 좋아하세요?</h2>
            <p>나의 취향에 맞는 향수를 찾아보세요.</p>
          </div>
          <Link href="/quiz">취향 테스트</Link>
        </section>

        <Suspense fallback={<p className="text-gray-600">불러오는 중...</p>}>
          <RecommendedSection />
        </Suspense>

        <Suspense fallback={<p className="text-gray-600">불러오는 중...</p>}>
          <NewSection />
        </Suspense>
      </div>
    </>
  );
}
