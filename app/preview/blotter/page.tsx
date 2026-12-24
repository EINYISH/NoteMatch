import { Suspense } from "react";
import { readdir } from "node:fs/promises";
import { join } from "node:path";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { pool } from "@/lib/db";
import type { Perfume } from "@/lib/types";
import Preview, { type Sample } from "./Preview";

export const metadata = { title: "시향지 미리보기", robots: { index: false, follow: false } };

// 최초 비교에 사용한 19개 중 13개는 이미 DB에 투명 이미지가 있다.
const dbPhotos = new Set([1, 3, 4, 6, 7, 8, 10, 11, 12, 14, 16, 18, 21]);
const baseline = new Set([...dbPhotos, 9, 13, 22, 23, 24, 26]);
type Row = Pick<
  Perfume,
  "id" | "name" | "image_url" | "scent_families" | "top_notes" | "middle_notes" | "base_notes"
> & { brand: string };

async function samples(): Promise<Sample[]> {
  const [files, { rows }] = await Promise.all([
    readdir(join(process.cwd(), "public", "perfume-cutouts")),
    pool.query<Row>(`SELECT p.id,p.name,b.name AS brand,p.image_url,p.scent_families,
      p.top_notes,p.middle_notes,p.base_notes
      FROM perfumes p JOIN brands b ON b.id=p.brand_id
      WHERE p.status <> 'HIDDEN' ORDER BY b.name,p.name,p.id`),
  ]);
  const photos = new Set(files);
  return rows.map((row) => {
    const id = Number(row.id),
      file = String(id).padStart(3, "0") + ".webp";
    const src = photos.has(file)
      ? "/perfume-cutouts/" + file
      : dbPhotos.has(id)
        ? row.image_url
        : null;
    return {
      id,
      name: row.name,
      brand: row.brand,
      src,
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
    return <p role="alert">상품을 불러오지 못했어요. DB 연결과 누끼 폴더를 확인해 주세요.</p>;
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
