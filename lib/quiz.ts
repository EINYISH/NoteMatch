import "server-only";
import { pool } from "@/lib/db";
import type { Perfume, PerfumeCardItem } from "@/lib/types";
import { io } from "next/cache";

export type QuizPerfume = PerfumeCardItem &
  Pick<Perfume, "scent_families" | "seasons" | "longevity">;

export async function getQuizPerfumes() {
  await io();

  const { rows } = await pool.query<QuizPerfume>(`
        SELECT
            p.id,
            p.name,
            p.price,
            p.image_url,
            p.status,
            p.scent_families,
            p.seasons,
            p.longevity,
            b.name AS brand_name
        FROM perfumes p
        JOIN brands b ON b.id = p.brand_id
        WHERE p.status <> 'HIDDEN'
    `);

  return rows.map((row) => ({
    ...row,
    price: Number(row.price),
  }));
}
export function getQuizScore(
  perfume: QuizPerfume,
  answers: Record<string, string>,
) {
  let score = 0;

  if (perfume.scent_families.includes(answers.scent)) {
    score += 4;
  }

  if (perfume.seasons.includes(answers.season)) {
    score += 2;
  }

  const longevity = perfume.longevity;

  if (
    (answers.longevity === "짧게" && longevity.startsWith("약함")) ||
    (answers.longevity === "적당하게" && longevity.startsWith("보통")) ||
    (answers.longevity === "오래" &&
      (longevity.startsWith("좋음") || longevity.startsWith("매우 좋음")))
  ) {
    score += 2;
  }

  if (
    (answers.price === "5만원 미만" && perfume.price < 50000) ||
    (answers.price === "5만원 이상 ~ 15만원 미만" &&
      perfume.price >= 50000 &&
      perfume.price < 150000) ||
    (answers.price === "15만원 이상" && perfume.price >= 150000)
  ) {
    score += 2;
  }

  return score;
}
export async function getQuizRecommendations(answers: Record<string, string>) {
  const perfumes = await getQuizPerfumes();

  return perfumes
    .map((perfume) => ({
      ...perfume,
      score: getQuizScore(perfume, answers),
    }))
    .filter((perfume) => perfume.score > 0)
    .sort((a, b) => b.score - a.score || a.price - b.price || a.id - b.id)
    .slice(0, 4);
}
