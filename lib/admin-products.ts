// 관리자 상품 등록·수정, 향수 노트 화면용 조회. 항상 최신 값을 보여 주려고 캐시하지 않는다.
// 권한은 확인하지 않는다. 부르는 페이지가 먼저 requireAdmin() 을 불러야 한다.
import "server-only";
import { pool } from "@/lib/db";
import type { Brand, Perfume, PerfumeStatus } from "@/lib/types";

export type EditablePerfume = Omit<Perfume, "created_at" | "cutout_image_url">;

/** 수정할 상품. 쇼핑몰 조회와 달리 숨긴 상품도 가져온다. */
export async function getEditablePerfume(id: number): Promise<EditablePerfume | null> {
  if (!Number.isInteger(id) || id < 1 || id > 2_147_483_647) return null;
  const { rows } = await pool.query<EditablePerfume>(
    `SELECT id, brand_id, name, description, volume_ml, top_notes, middle_notes, base_notes,
            scent_families, seasons, longevity, suits, moods, occasions, image_url, price, stock,
            status, is_recommended
       FROM perfumes WHERE id = $1`,
    [id],
  );
  return rows[0] ?? null;
}

export type ProductFormOptions = {
  brands: Brand[];
  /** 이미 쓰고 있는 노트 이름 (입력 추천용) */
  notes: string[];
  /** 메인에 보이는 추천 상품 수. 지금 수정하는 상품은 빼고 센다. */
  otherRecommended: number;
};

export async function getProductFormOptions(perfumeId = 0): Promise<ProductFormOptions> {
  const [brands, others] = await Promise.all([
    pool.query<Brand>("SELECT id, name FROM brands ORDER BY name"),
    pool.query<Omit<ProductFormOptions, "brands">>(
      `SELECT ARRAY(SELECT DISTINCT unnest(top_notes || middle_notes || base_notes)
                      FROM perfumes ORDER BY 1) AS notes,
              (SELECT COUNT(*)::int FROM perfumes
                WHERE is_recommended AND status <> 'HIDDEN' AND id <> $1) AS "otherRecommended"`,
      [perfumeId],
    ),
  ]);
  return { brands: brands.rows, ...others.rows[0] };
}

export type NoteLayer = "top" | "middle" | "base";
export type NoteUsage = {
  name: string;
  /** 이 노트를 쓰는 위치 */
  layers: NoteLayer[];
  perfumes: { id: number; name: string; brand_name: string; status: PerfumeStatus }[];
};

/** 노트마다 쓰는 위치와 상품. 노트 표가 따로 없어 상품에 적힌 노트를 모은다. 많이 쓰는 순. */
export async function getNoteUsages(): Promise<NoteUsage[]> {
  const { rows } = await pool.query<NoteUsage>(
    `SELECT n.name,
            array_agg(DISTINCT n.layer) AS layers,
            jsonb_agg(DISTINCT jsonb_build_object(
              'id', p.id, 'name', p.name, 'brand_name', b.name, 'status', p.status)) AS perfumes
       FROM perfumes p
       JOIN brands b ON b.id = p.brand_id
      CROSS JOIN LATERAL (
              SELECT 'top' AS layer, unnest(p.top_notes) AS name
              UNION ALL SELECT 'middle', unnest(p.middle_notes)
              UNION ALL SELECT 'base', unnest(p.base_notes)) n
      GROUP BY n.name
      ORDER BY COUNT(DISTINCT p.id) DESC, n.name`,
  );
  return rows;
}
