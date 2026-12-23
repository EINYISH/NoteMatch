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
export async function withdrawProfile() {
  const user = await requireUser();

  const result = await pool.query(
    `UPDATE public.profiles
     SET deleted_at = NOW()
     WHERE id = $1 AND deleted_at IS NULL`,
    [user.id],
  );

  if (result.rowCount !== 1) {
    throw new Error("회원 탈퇴에 실패했습니다.");
  }

  await logout();
}
