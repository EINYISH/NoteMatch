import "server-only";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { pool } from "@/lib/db";

/** 탈퇴(deleted_at)한 회원인지. 로그인 계정 자체는 Supabase 에 남아 있어서 따로 확인한다 */
export async function isWithdrawn(userId: string) {
  const { rowCount } = await pool.query(
    "SELECT 1 FROM profiles WHERE id = $1 AND deleted_at IS NOT NULL",
    [userId],
  );
  return rowCount === 1;
}

/** 로그인한 회원. 탈퇴한 회원은 다른 기기에 로그인이 남아 있어도 비로그인으로 본다 */
export async function getCurrentUser() {
  await io();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user || (await isWithdrawn(user.id))) return null;
  return user;
}

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

export async function isAdmin(userId: string) {
  const { rows } = await pool.query(
    "SELECT role FROM profiles WHERE id = $1 AND deleted_at IS NULL",
    [userId],
  );
  return rows[0]?.role === "admin";
}

export async function requireAdmin() {
  const user = await requireUser();
  if (!(await isAdmin(user.id))) redirect("/admin/403");
  return user;
}
