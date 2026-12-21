import "server-only";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { pool } from "@/lib/db";

export async function getCurrentUser() {
  // Supabase getUser()가 내부에서 Date.now()를 쓰므로, 요청 시점으로 미뤄서 prerender에서 제외한다.
  await io();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
}

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

export async function requireAdmin() {
  const user = await requireUser();
  const { rows } = await pool.query("select role from profiles where email = $1", [
    user.email,
  ]);
  if (rows[0]?.role !== "admin") redirect("/admin/403");
  return user;
}
