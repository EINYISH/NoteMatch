// 2.1 메인 페이지용 향수 조회: 추천 향수 · 신상품
import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { pool } from "@/lib/db";
import type { Perfume } from "@/lib/types";

/** 메인 페이지 카드에 필요한 값만 담은 모양 */
export type HomePerfume = Pick<
  Perfume,
  "id" | "name" | "price" | "image_url" | "status"
> & { brand_name: string };

/** 메인 페이지에 보여 줄 개수 (와이어프레임: 한 줄에 4개) */
const HOME_LIMIT = 4;

/** 관리자가 향수를 바꾸면 revalidateTag(PERFUMES_TAG) 로 캐시를 새로 고친다 */
export const PERFUMES_TAG = "perfumes";

type Row = Omit<HomePerfume, "price"> & { price: string | number };

function toHomePerfume(row: Row): HomePerfume {
  // pg 는 numeric 컬럼을 문자열로 주기도 해서 숫자로 맞춘다
  return { ...row, price: Number(row.price) };
}

// 숨김(HIDDEN)은 빼고 판매 중 · 품절만 보여 준다
const SELECT_HOME = `
  SELECT p.id, p.name, p.price, p.image_url, p.status, b.name AS brand_name
  FROM perfumes p
  JOIN brands b ON b.id = p.brand_id
  WHERE p.status <> 'HIDDEN'`;

/** 추천 향수: 관리자가 추천(is_recommended)으로 고른 향수 */
export async function getRecommendedPerfumes(): Promise<HomePerfume[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(PERFUMES_TAG);

  const { rows } = await pool.query<Row>(
    `${SELECT_HOME} AND p.is_recommended = true
     ORDER BY p.created_at DESC, p.id DESC
     LIMIT $1`,
    [HOME_LIMIT],
  );
  return rows.map(toHomePerfume);
}

/** 신상품: 등록일(created_at) 최신순 */
export async function getNewPerfumes(): Promise<HomePerfume[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(PERFUMES_TAG);

  const { rows } = await pool.query<Row>(
    `${SELECT_HOME}
     ORDER BY p.created_at DESC, p.id DESC
     LIMIT $1`,
    [HOME_LIMIT],
  );
  return rows.map(toHomePerfume);
}
