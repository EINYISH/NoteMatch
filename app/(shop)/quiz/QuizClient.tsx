"use client";

import { useState } from "react";
import { questions } from "./questions";
import { useRouter } from "next/navigation";

export default function QuizClient() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});

  const question = questions[step];

  return (
    <div className="mt-8">
      <p className="text-sm text-gray-500">
        질문 {step + 1} / {questions.length}
      </p>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-gray-200">
        <div
          className="h-full rounded-full bg-gray-700 transition-all"
          style={{
            width: `${((step + 1) / questions.length) * 100}%`,
          }}
        />
      </div>

      <h2 className="mt-4 text-xl font-bold">{question.title}</h2>

      <div className="mt-6 grid grid-cols-2 gap-3">
        {question.options.map((option) => (
          <button
            key={option}
            type="button"
            onClick={() =>
              setAnswers((prev) => ({
                ...prev,
                [question.id]: option,
              }))
            }
            className={`rounded-lg border p-4 hover:bg-gray-100 ${
              answers[question.id] === option
                ? "border-gray-500 bg-gray-200 font-bold"
                : "border-gray-300"
            }`}
          >
            {option}
          </button>
        ))}
      </div>
      <div className="mt-8 flex justify-between">
        <button
          type="button"
          disabled={step === 0}
          onClick={() => setStep(step - 1)}
          className="rounded-lg border px-5 py-2 disabled:opacity-40"
        >
          이전
        </button>

        <button
          type="button"
          disabled={!answers[question.id]}
          onClick={() => {
            if (step === questions.length - 1) {
              const params = new URLSearchParams(answers);
              router.push(`/quiz/result?${params.toString()}`);
            } else {
              setStep(step + 1);
            }
          }}
          className="rounded-lg bg-gray-800 px-5 py-2 text-white disabled:opacity-40"
        >
          {step === questions.length - 1 ? "결과 보기" : "다음"}
        </button>
      </div>
    </div>
  );
}
