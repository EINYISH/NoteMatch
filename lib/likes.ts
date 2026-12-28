// 좋아요 조회. 표는 supabase/migrations/20261228220000_add_likes.sql
import "server-only";
import { requireUser } from "@/lib/auth";
import { pool } from "@/lib/db";
import type { PerfumeListItem } from "@/lib/types";

/** 하트를 채워서 보여 줄 향수 번호. 못 읽어도 쇼핑 화면은 그대로 보여 준다 */
export async function getLikedIds(userId: string): Promise<number[]> {
  try {
    const { rows } = await pool.query<{ perfume_id: number }>(
      "SELECT perfume_id FROM likes WHERE user_id = $1",
      [userId],
    );
    return rows.map((row) => row.perfume_id);
  } catch (error) {
    console.error("좋아요 조회 실패", error);
    return [];
  }
}

/** 좋아요 화면: 최근에 누른 순서. 숨김은 빼고 품절은 보여 준다 */
export async function getLikedPerfumes(): Promise<PerfumeListItem[]> {
  const user = await requireUser();
  const { rows } = await pool.query<PerfumeListItem>(
    `SELECT p.id, p.name, p.price, p.image_url, p.status, b.name AS brand_name,
            p.cutout_image_url, p.scent_families, p.top_notes, p.middle_notes, p.base_notes
     FROM likes l
     JOIN perfumes p ON p.id = l.perfume_id
     JOIN brands b ON b.id = p.brand_id
     WHERE l.user_id = $1 AND p.status <> 'HIDDEN'
     ORDER BY l.created_at DESC, p.id DESC`,
    [user.id],
  );
  return rows.map((row) => ({ ...row, price: Number(row.price) }));
}
