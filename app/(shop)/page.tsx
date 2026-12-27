// 2.1 메인 페이지

import PerfumeCard from "@/components/perfume/PerfumeCard";
import PerfumeGrid from "@/components/perfume/PerfumeGrid";
import Link from "next/link";
import { getNewPerfumes, getRecommendedPerfumes } from "@/lib/perfumes";
import { Suspense } from "react";
import { LinkButton } from "@/components/ui/Button";

/** 추천 향수: 관리자가 추천으로 고른 향수 4개 */
async function RecommendedSection() {
  const perfumes = await getRecommendedPerfumes();

  return (
    <section className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-gray-900">추천 향수</h2>
        <Link
          href="/products"
          className="text-sm text-gr
ay-700 hover:underline"
        >
          더 보기 &gt;
        </Link>
      </div>
      <PerfumeGrid perfumes={perfumes} />
    </section>
  );
}

/** 신상품: 등록일 최신순 4개 */
async function NewSection() {
  const perfumes = await getNewPerfumes();

  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-xl font-bold text-gray-900">신 상품</h2>
      <PerfumeGrid perfumes={perfumes} />
    </section>
  );
}

export default function Home() {
  return (
    <div>
      <div className="mx-auto flex max-w-[1200px] flex-col gap-12 px-10 py-10">
        {/* 배너 */}
        <section className="flex flex-wrap items-center gap-10">
          <div
            role="img"
            aria-label="배너 이미지 자리"
            className="relative aspect-video min-w-[300px] flex-1 basis-[480px] border border-gray-300 bg-gray-200"
          >
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              aria-hidden="true"
              className="absolute inset-0 h-full w-full"
            >
              <line
                x1="0"
                y1="0"
                x2="100"
                y2="100"
                stroke="#999"
                vectorEffect="non-scaling-stroke"
              />
              <line
                x1="100"
                y1="0"
                x2="0"
                y2="100"
                stroke="#999"
                vectorEffect="non-scaling-stroke"
              />
            </svg>
          </div>

          <div className="flex flex-1 basis-[300px] flex-col items-start gap-4">
            <h1 className="text-4xl font-bold leading-tight text-gray-900">
              좋아하는 향,
              <br />더 싸게 찾기
            </h1>
            <p className="text-[15px] leading-relaxed text-gray-600">
              노트가 비슷한 향수를
              <br />
              10ml당 가격으로 비교해요
            </p>
            <LinkButton href="/products" variant="primary" size="lg">
              향수 둘러보기
            </LinkButton>
          </div>
        </section>
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-gray-300 p-6">
          <div>
            <h2 className="text-lg font-bold">어떤 향을 좋아하세요?</h2>
            <p className="mt-1 text-sm text-gray-600">
              나의 취향에 맞는 향수를 찾아보세요.
            </p>
          </div>

          <LinkButton href="/quiz" variant="secondary">
            취향 테스트
          </LinkButton>
        </section>

        {/* DB를 읽는 구역은 Suspense 로 감싸서 따로 불러온다 (Cache Components) */}
        <Suspense fallback={<p className="text-gray-600">불러오는 중...</p>}>
          <RecommendedSection />
        </Suspense>

        <Suspense fallback={<p className="text-gray-600">불러오는 중...</p>}>
          <NewSection />
        </Suspense>
      </div>
    </div>
  );
}
