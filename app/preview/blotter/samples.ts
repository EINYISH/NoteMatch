import "server-only";
import { blotterPhoto } from "@/components/perfume/blotter/photo";
import { pool } from "@/lib/db";
import type { Perfume } from "@/lib/types";
import type { Sample } from "./Preview";

// 최초 비교한 19개는 필터에만 사용한다.
const baseline = new Set([1, 3, 4, 6, 7, 8, 9, 10, 11, 12, 13, 14, 16, 18, 21, 22, 23, 24, 26]);
type Row = Pick<
  Perfume,
  "id" | "name" | "price" | "volume_ml" | "image_url" | "cutout_image_url" |
  "scent_families" | "top_notes" | "middle_notes" | "base_notes"
> & { brand: string };

export type ProductSample = Sample & { price: number; volume: number };

export async function samples(ids?: number[]): Promise<ProductSample[]> {
  const { rows } = await pool.query<Row>(
    `SELECT p.id,p.name,b.name AS brand,p.price,p.volume_ml,p.image_url,p.cutout_image_url,p.scent_families,
      p.top_notes,p.middle_notes,p.base_notes
      FROM perfumes p JOIN brands b ON b.id=p.brand_id
      WHERE p.status <> 'HIDDEN' AND ($1::int[] IS NULL OR p.id = ANY($1))
      ORDER BY b.name,p.name,p.id`,
    [ids ?? null],
  );
  return rows.map((row) => {
    const id = Number(row.id);
    return {
      id,
      name: row.name,
      price: Number(row.price),
      volume: Number(row.volume_ml),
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
