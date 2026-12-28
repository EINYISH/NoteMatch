"use server";

import { refresh } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { pool } from "@/lib/db";

export type LikeResult = { ok: true } | { ok: false; message: string; needsLogin?: boolean };

const FOREIGN_KEY_VIOLATION = "23503";

/** 좋아요를 켜거나 끈다. 뒤집지 않고 원하는 상태를 받아서, 같은 요청이 두 번 와도 결과가 같다 */
export async function setLike(perfumeId: number, liked: boolean): Promise<LikeResult> {
  if (!Number.isInteger(perfumeId) || perfumeId < 1 || perfumeId > 2_147_483_647) {
    return { ok: false, message: "상품 번호가 올바르지 않습니다." };
  }
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: "로그인이 필요합니다.", needsLogin: true };

  try {
    await pool.query(
      liked
        ? "INSERT INTO likes (user_id, perfume_id) VALUES ($1, $2) ON CONFLICT DO NOTHING"
        : "DELETE FROM likes WHERE user_id = $1 AND perfume_id = $2",
      [user.id, perfumeId],
    );
  } catch (error) {
    if ((error as { code?: string }).code === FOREIGN_KEY_VIOLATION) {
      return { ok: false, message: "상품을 찾을 수 없습니다." };
    }
    console.error("좋아요 저장 실패", error);
    return { ok: false, message: "저장하지 못했어요. 잠시 후 다시 시도해 주세요." };
  }

  // 하트와 좋아요 목록은 캐시하지 않으므로 지금 화면만 다시 그리면 된다
  refresh();
  return { ok: true };
}
