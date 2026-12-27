import RestartQuizButton from "./RestartQuizButton";
import { getQuizRecommendations } from "@/lib/quiz";
import PerfumeCard from "@/components/perfume/PerfumeCard";

import Link from "next/link";
import { Suspense } from "react";
import { questions } from "../questions";

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default function QuizResultPage({ searchParams }: Props) {
  return (
    <div className="mx-auto max-w-4xl px-6 py-12">
      <h1 className="text-2xl font-bold">나에게 어울리는 향수</h1>

      <Suspense fallback={<p>분석 중입니다...</p>}>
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
      return <Link href="/quiz">취향 테스트 다시 시작하기</Link>;
    }

    answers[question.id] = value;
  }

  const perfumes = await getQuizRecommendations(answers);

  return (
    <div className="mt-6">
      <div className="flex flex-wrap gap-2">
        {questions.map((question) => (
          <span
            key={question.id}
            className="rounded-full bg-gray-100 px-4 py-2 text-sm"
          >
            {answers[question.id]}
          </span>
        ))}
      </div>
      <h2 className="mt-8 text-xl font-bold">맞춤 추천 향수</h2>
      <p className="mt-2 text-sm text-gray-600">
        선택한 가격대와 다른 상품이 포함될 수 있습니다.
      </p>
      {perfumes.length === 0 ? (
        <p className="mt-6">조건에 맞는 향수가 없습니다.</p>
      ) : (
        <div className="mt-6 grid grid-cols-2 gap-6 md:grid-cols-4">
          {perfumes.map((perfume) => (
            <div key={perfume.id}>
              <p className="mb-2 font-bold">취향 일치 {perfume.score * 10}%</p>
              <PerfumeCard perfume={perfume} />
            </div>
          ))}
        </div>
      )}
      <RestartQuizButton />
    </div>
  );
}
