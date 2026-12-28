"use server";

import { pool } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { logout } from "@/lib/actions/auth";

export async function updateProfile(formData: FormData) {
  const user = await requireUser();

  const name = String(formData.get("name") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  const address = String(formData.get("address") ?? "").trim();

  if (!name) {
    throw new Error("이름을 입력해 주세요.");
  }

  const result = await pool.query(
    `UPDATE public.profiles
     SET name = $1, phone = $2, address = $3
     WHERE id = $4 AND deleted_at IS NULL`,
    [name, phone || null, address || null, user.id],
  );

  if (result.rowCount !== 1) {
    throw new Error("회원정보를 수정할 수 없습니다.");
  }

  revalidatePath("/mypage/myinfo");
  revalidatePath("/mypage/edit");
  redirect("/mypage/myinfo");
}

/** 회원 탈퇴: 주문 내역이 회원을 참조하므로 지우지 않고 탈퇴 시각만 남긴 뒤 로그아웃한다. 실패했을 때만 돌아온다 */
export async function withdrawProfile(): Promise<{ message: string } | void> {
  const user = await requireUser();

  try {
    const { rowCount } = await pool.query(
      `UPDATE public.profiles
       SET deleted_at = NOW()
       WHERE id = $1 AND deleted_at IS NULL`,
      [user.id],
    );
    if (rowCount !== 1) return { message: "회원정보를 찾을 수 없습니다." };
  } catch (error) {
    console.error("회원 탈퇴 실패", error);
    return { message: "탈퇴하지 못했습니다. 잠시 후 다시 시도해 주세요." };
  }

  // redirect 는 오류를 던져 이동하므로 try 밖에서 부른다
  return logout();
}
