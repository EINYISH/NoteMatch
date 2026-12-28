import ScentLoading from "@/components/ui/ScentLoading";
import RestartQuizButton from "./RestartQuizButton";
import { getQuizRecommendations } from "@/lib/quiz";
import catalog from "@/components/perfume/catalog/Catalog.module.css";
import { Card } from "@/components/perfume/catalog/CatalogGrid";
import shop from "@/components/ui/Shop.module.css";

import Link from "next/link";
import { Suspense } from "react";
import { questions } from "../questions";
import styles from "../quiz.module.css";

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default function QuizResultPage({ searchParams }: Props) {
  return (
    <div className={shop.page}>
      <h1 className={shop.title}>나에게 어울리는 향수</h1>

      <Suspense fallback={<ScentLoading label="취향에 맞는 향을 고르는 중이에요" />}>
        <QuizResult searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function QuizResult({ searchParams }: Props) {
  const params = await searchParams;
  const answers: Record<string, string> = {};

  for (const question of questions) {
    const value = params[question.id];

    if (typeof value !== "string" || !question.options.includes(value)) {
      return <Link href="/quiz" className={shop.primary}>취향 테스트 다시 시작하기</Link>;
    }

    answers[question.id] = value;
  }

  const perfumes = await getQuizRecommendations(answers);

  return (
    <div>
      <div className={styles.answers}>
        {questions.map((question) => (
          <span key={question.id}>{answers[question.id]}</span>
        ))}
      </div>
      <div className={styles.head}>
        <h2 className={shop.subtitle}>맞춤 추천 향수</h2>
        <p className={shop.guide}>선택한 가격대 안에서 취향에 잘 맞는 순서로 골랐어요.</p>
      </div>
      {perfumes.length === 0 ? (
        <p className={styles.none}>조건에 맞는 향수가 없습니다.</p>
      ) : (
        <ul className={catalog.grid}>
          {perfumes.map((perfume) => (
            <li key={perfume.id}>
              <p className={styles.score}>취향 일치 {perfume.score * 10}%</p>
              <Card perfume={perfume} />
            </li>
          ))}
        </ul>
      )}
      <RestartQuizButton />
    </div>
  );
}
