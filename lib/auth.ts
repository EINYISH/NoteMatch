import "server-only";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { pool } from "@/lib/db";

export async function getCurrentUser() {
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
