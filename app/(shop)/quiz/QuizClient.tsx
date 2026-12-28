"use client";

import { useState } from "react";
import shop from "@/components/ui/Shop.module.css";
import { questions } from "./questions";
import { useRouter } from "next/navigation";
import styles from "./quiz.module.css";

export default function QuizClient() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});

  const question = questions[step];

  return (
    <div>
      <p className={styles.step}>
        질문 {step + 1} / {questions.length}
      </p>
      <div className={styles.bar}>
        <div
          style={{
            width: `${((step + 1) / questions.length) * 100}%`,
          }}
        />
      </div>

      <h2 className={styles.question}>{question.title}</h2>

      <div className={styles.options}>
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
            aria-pressed={answers[question.id] === option}
            className={styles.option}
          >
            {option}
          </button>
        ))}
      </div>
      <div className={styles.actions}>
        <button
          type="button"
          disabled={step === 0}
          onClick={() => setStep(step - 1)}
          className={shop.button}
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
          className={shop.primary}
        >
          {step === questions.length - 1 ? "결과 보기" : "다음"}
        </button>
      </div>
    </div>
  );
}
