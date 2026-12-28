import "server-only";
import { pool } from "@/lib/db";
import type { Taste } from "@/lib/taste";
import type { Perfume, PerfumeListItem } from "@/lib/types";
import { io } from "next/cache";

export type QuizPerfume = PerfumeListItem &
  Pick<Perfume, "seasons" | "longevity">;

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
            p.cutout_image_url,
            p.top_notes,
            p.middle_notes,
            p.base_notes,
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

/** 고른 가격대 안의 향수인지 */
function inPriceRange(price: number, range: string) {
  if (range === "5만원 미만") return price < 50000;
  if (range === "5만원 이상 ~ 15만원 미만") return price >= 50000 && price < 150000;
  return range === "15만원 이상" && price >= 150000;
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

  if (inPriceRange(perfume.price, answers.price)) {
    score += 2;
  }

  return score;
}

/** 가격대는 반드시 지키고, 그 안에서 향·계절·지속력이 잘 맞는 순으로 네 개 고른다 */
export async function getQuizRecommendations(answers: Record<string, string>) {
  const perfumes = await getQuizPerfumes();

  return perfumes
    .filter((perfume) => inPriceRange(perfume.price, answers.price))
    .map((perfume) => ({
      ...perfume,
      score: getQuizScore(perfume, answers),
    }))
    // 가격대(2점)만 맞는 향수는 추천하지 않는다
    .filter((perfume) => perfume.score > 2)
    .sort((a, b) => b.score - a.score || a.price - b.price || a.id - b.id)
    .slice(0, 4);
}

/** 회원이 저장한 취향으로 판매 중인 향수를 네 개 고른다. 고르지 않은 항목은 따지지 않는다 */
export async function getTasteRecommendations({ scents, seasons, price }: Taste) {
  const perfumes = await getQuizPerfumes();
  const matched = (picked: string[], values: string[]) =>
    picked.filter((value) => values.includes(value)).length;

  return perfumes
    .filter((perfume) => perfume.status === "ON_SALE")
    .filter((perfume) => !price || inPriceRange(perfume.price, price))
    .map((perfume) => ({
      ...perfume,
      scentMatch: matched(scents, perfume.scent_families),
      seasonMatch: matched(seasons, perfume.seasons),
    }))
    // 좋아하는 향을 골랐다면 그 향이 하나는 있어야 한다
    .filter((perfume) => scents.length === 0 || perfume.scentMatch > 0)
    .sort(
      (a, b) =>
        b.scentMatch - a.scentMatch ||
        b.seasonMatch - a.seasonMatch ||
        a.price - b.price ||
        a.id - b.id,
    )
    .slice(0, 4);
}
