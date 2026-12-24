import { Suspense } from "react";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { blotterPhoto } from "@/components/perfume/blotter/photo";
import { pool } from "@/lib/db";
import type { Perfume } from "@/lib/types";
import Preview, { type Sample } from "./Preview";

export const metadata = { title: "시향지 미리보기", robots: { index: false, follow: false } };

// 최초 비교한 19개는 필터에만 사용한다.
const baseline = new Set([1, 3, 4, 6, 7, 8, 9, 10, 11, 12, 13, 14, 16, 18, 21, 22, 23, 24, 26]);
type Row = Pick<
  Perfume,
  "id" | "name" | "image_url" | "cutout_image_url" | "scent_families" | "top_notes" | "middle_notes" | "base_notes"
> & { brand: string };

async function samples(): Promise<Sample[]> {
  const { rows } = await pool.query<Row>(
    `SELECT p.id,p.name,b.name AS brand,p.image_url,p.cutout_image_url,p.scent_families,
      p.top_notes,p.middle_notes,p.base_notes
      FROM perfumes p JOIN brands b ON b.id=p.brand_id
      WHERE p.status <> 'HIDDEN' ORDER BY b.name,p.name,p.id`,
  );
  return rows.map((row) => {
    const id = Number(row.id);
    return {
      id,
      name: row.name,
      brand: row.brand,
      src: blotterPhoto(row),
      baseline: baseline.has(id),
      families: row.scent_families ?? [],
      top: row.top_notes ?? [],
      middle: row.middle_notes ?? [],
      base: row.base_notes ?? [],
    };
  });
}

async function Catalog() {
  await connection();
  let items;
  try {
    items = await samples();
  } catch {
    return <p role="alert">상품을 불러오지 못했어요. DB 연결과 누끼 주소 컬럼을 확인해 주세요.</p>;
  }
  return <Preview items={items} />;
}
export default function Page() {
  if (process.env.NODE_ENV !== "development") notFound();
  return (
    <Suspense fallback={<p>시향할 향수를 불러오는 중…</p>}>
      <Catalog />
    </Suspense>
  );
}
