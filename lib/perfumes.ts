// 2.1 메인 페이지용 향수 조회: 추천 향수 · 신상품
import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { pool } from "@/lib/db";
import { DUPE_PRICE_LIMIT } from "@/lib/similarity";
import type {
  BrandItem,
  DupeItem,
  ExhibitionPerfume,
  Perfume,
  PerfumeKind,
  PerfumeListItem,
} from "@/lib/types";

/** 메인 페이지에 보여 줄 개수 (와이어프레임: 한 줄에 4개) */
const HOME_LIMIT = 4;

/** 관리자가 향수를 바꾸면 revalidateTag(PERFUMES_TAG) 로 캐시를 새로 고친다 */
export const PERFUMES_TAG = "perfumes";

type Row = Omit<PerfumeListItem, "price"> & { price: string | number };

function toListItem(row: Row): PerfumeListItem {
  // pg 는 numeric 컬럼을 문자열로 주기도 해서 숫자로 맞춘다
  return { ...row, price: Number(row.price) };
}

// 숨김(HIDDEN)은 빼고 판매 중 · 품절만 보여 준다
const SELECT_HOME = `
  SELECT p.id, p.name, p.price, p.image_url, p.status, b.name AS brand_name,
         p.cutout_image_url, p.scent_families, p.top_notes, p.middle_notes, p.base_notes
  FROM perfumes p
  JOIN brands b ON b.id = p.brand_id
  WHERE p.status <> 'HIDDEN'`;

/** 추천 향수: 관리자가 추천(is_recommended)으로 고른 향수. 4개가 안 되면 많이 팔린 판매 중 향수로 채운다 */
export async function getRecommendedPerfumes(): Promise<PerfumeListItem[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(PERFUMES_TAG);

  const { rows } = await pool.query<Row>(
    `${SELECT_HOME} AND (p.is_recommended OR p.status = 'ON_SALE')
     ORDER BY p.is_recommended DESC,
              (SELECT COALESCE(SUM(oi.quantity), 0)
                 FROM order_items oi JOIN orders o ON o.id = oi.order_id
                WHERE oi.perfume_id = p.id AND o.status <> 'CANCELLED') DESC,
              p.id
     LIMIT $1`,
    [HOME_LIMIT],
  );
  return rows.map(toListItem);
}

/** 신상품: 등록일(created_at) 최신순 */
export async function getNewPerfumes(): Promise<PerfumeListItem[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(PERFUMES_TAG);

  const { rows } = await pool.query<Row>(
    `${SELECT_HOME}
     ORDER BY p.created_at DESC, p.id DESC
     LIMIT $1`,
    [HOME_LIMIT],
  );
  return rows.map(toListItem);
}

export type ListFilter = {
  /** 향조: 하나라도 맞으면 보여 준다. 비어 있으면 전체 */
  families: string[];
  top: string[];
  middle: string[];
  base: string[];
  sort: "latest" | "price_asc" | "price_desc" | "popular";
  page: number;
  /** 검색어: 향수명 · 브랜드 · 노트 부분 일치. 없으면 전체 */
  q?: string;
  /** 브랜드 번호. 없으면 전체 */
  brand?: number;
  /** 오리지널만 또는 듀프만. 없으면 전체 */
  kind?: PerfumeKind;
};
export const PAGE_SIZE = 12;

const ORDER_BY = {
  latest: "p.created_at DESC, p.id DESC",
  price_asc: "p.price ASC, p.id DESC",
  price_desc: "p.price DESC, p.id DESC",
  popular: "sold DESC, p.id DESC",
} as const;

export async function getPerfumeList(f: ListFilter) {
  "use cache"; // 인자(f)가 캐시 키가 됨
  cacheLife("hours");
  cacheTag(PERFUMES_TAG);

  const { rows } = await pool.query<Row & { total: string }>(
    `SELECT p.id, p.name, p.price, p.image_url, p.status, b.name AS brand_name,
            p.cutout_image_url, p.scent_families, p.top_notes, p.middle_notes, p.base_notes,
            COALESCE(s.sold, 0) AS sold, COUNT(*) OVER() AS total
     FROM perfumes p
     JOIN brands b ON b.id = p.brand_id
     LEFT JOIN (
       SELECT oi.perfume_id, SUM(oi.quantity) AS sold
       FROM order_items oi JOIN orders o ON o.id = oi.order_id
       WHERE o.status <> 'CANCELLED' GROUP BY oi.perfume_id
     ) s ON s.perfume_id = p.id
     WHERE p.status <> 'HIDDEN'
       AND ($1::text[] = '{}' OR p.top_notes    @> $1)
       AND ($2::text[] = '{}' OR p.middle_notes @> $2)
       AND ($3::text[] = '{}' OR p.base_notes   @> $3)
       AND ($7::text[] = '{}' OR p.scent_families && $7)
       AND ($8::int IS NULL OR p.brand_id = $8)
       -- 듀프 기준은 lib/similarity.ts 의 isDupe 와 같다
       AND ($9::text IS NULL OR (p.price < $10::numeric) = ($9 = 'dupe'))
       -- LIKE 대신 strpos: 검색어의 %, _ 를 글자 그대로 찾는다
       AND ($6::text = ''
            OR strpos(lower(p.name), lower($6)) > 0
            OR strpos(lower(b.name), lower($6)) > 0
            OR EXISTS (
              SELECT 1 FROM unnest(p.top_notes || p.middle_notes || p.base_notes) AS n
              WHERE strpos(lower(n), lower($6)) > 0))
     ORDER BY ${ORDER_BY[f.sort]}
     LIMIT $4 OFFSET $5`,
    [f.top, f.middle, f.base, PAGE_SIZE, (f.page - 1) * PAGE_SIZE, f.q ?? "", f.families, f.brand ?? null,
      f.kind ?? null, DUPE_PRICE_LIMIT],
  );
  return {
    perfumes: rows.map(toListItem),
    total: Number(rows[0]?.total ?? 0),
  };
}

/** 브랜드 메뉴용: 보여 줄 향수가 있는 브랜드와 향수 개수 */
export async function getBrands(): Promise<BrandItem[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(PERFUMES_TAG);

  const { rows } = await pool.query<BrandItem>(
    `SELECT b.id, b.name, COUNT(*)::int AS count
     FROM brands b
     JOIN perfumes p ON p.brand_id = b.id
     WHERE p.status <> 'HIDDEN'
     GROUP BY b.id, b.name
     ORDER BY b.name`,
  );
  return rows;
}

export type PerfumeDetail = Perfume & { brand_name: string };

export async function getPerfumeDetail(
  id: number,
): Promise<PerfumeDetail | null> {
  "use cache";
  cacheLife("hours");
  cacheTag(PERFUMES_TAG, `perfume-${id}`);

  const { rows } = await pool.query(
    `SELECT p.*, b.name AS brand_name
       FROM perfumes p JOIN brands b ON b.id = p.brand_id
      WHERE p.id = $1 AND p.status <> 'HIDDEN'`,
    [id],
  );
  const row = rows[0];
  return row ? { ...row, price: Number(row.price) } : null;
}

/** 듀프 찾기용 전체 향수. 숨김은 뺀다 */
export async function getDupePool(): Promise<DupeItem[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(PERFUMES_TAG);

  const { rows } = await pool.query<Row & Pick<DupeItem, "volume_ml">>(
    `SELECT p.id, p.name, p.price, p.volume_ml, p.image_url, p.status, b.name AS brand_name,
            p.cutout_image_url, p.scent_families, p.top_notes, p.middle_notes, p.base_notes
     FROM perfumes p
     JOIN brands b ON b.id = p.brand_id
     WHERE p.status <> 'HIDDEN'
     ORDER BY p.id`,
  );
  return rows.map((row) => ({ ...row, price: Number(row.price) }));
}

/** 브랜드 기획전용 전체 향수: 최근에 등록한 순서. 숨김은 뺀다 */
export async function getExhibitionPerfumes(): Promise<ExhibitionPerfume[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(PERFUMES_TAG);

  const { rows } = await pool.query<Omit<ExhibitionPerfume, "price"> & Pick<Row, "price">>(
    `SELECT p.id, p.brand_id, p.name, p.price, p.volume_ml, p.image_url, p.status,
            b.name AS brand_name, p.cutout_image_url, p.scent_families,
            p.top_notes, p.middle_notes, p.base_notes,
            p.suits, p.moods, p.occasions, p.seasons, p.longevity
     FROM perfumes p
     JOIN brands b ON b.id = p.brand_id
     WHERE p.status <> 'HIDDEN'
     ORDER BY p.created_at DESC, p.id DESC`,
  );
  return rows.map((row) => ({ ...row, price: Number(row.price) }));
}
