// 상품 등록·수정 서버 액션. 주소만 알면 누구나 부를 수 있으므로 모두 requireAdmin() 으로 시작한다.
"use server";

import { updateTag } from "next/cache";
import type { PoolClient } from "pg";
import { requireAdmin } from "@/lib/auth";
import { pool } from "@/lib/db";
import { IMAGE_HOSTS } from "@/lib/image-hosts";
import { PERFUMES_TAG } from "@/lib/perfumes";
import {
  parseProduct,
  RECOMMENDED_MAX,
  type ProductErrors,
  type ProductInput,
} from "@/lib/validators";

export type SaveProductResult =
  | { ok: true; id: number }
  | {
      ok: false;
      message: string;
      errors?: ProductErrors;
      /** 수정하는 동안 재고가 바뀌었을 때, 지금 DB 의 재고 */
      currentStock?: number;
    };

const CHECK_INPUT = "입력한 내용을 확인해 주세요.";

class ProductError extends Error {
  constructor(
    message: string,
    readonly errors?: ProductErrors,
    readonly currentStock?: number,
  ) {
    super(message);
  }
}

export async function createProduct(form: FormData): Promise<SaveProductResult> {
  await requireAdmin();
  return save(form, 0, async (db, value, brandId) => {
    const { rows } = await db.query<{ id: number }>(
      `INSERT INTO perfumes
         (brand_id, name, description, volume_ml, top_notes, middle_notes, base_notes,
          scent_families, seasons, longevity, image_url, price, status, is_recommended,
          suits, moods, occasions, stock)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15,
               $16, $17, $18)
       RETURNING id`,
      [...columns(value, brandId), value.stock],
    );
    return rows[0].id;
  });
}

/** loadedStock: 수정 화면을 열었을 때의 재고 */
export async function updateProduct(
  id: number,
  loadedStock: number,
  form: FormData,
): Promise<SaveProductResult> {
  await requireAdmin();
  if (!Number.isInteger(id) || id < 1 || id > 2_147_483_647) {
    return { ok: false, message: "상품 번호가 올바르지 않습니다." };
  }

  return save(form, id, async (db, value, brandId) => {
    // 상품을 잠가, 저장하는 동안 들어온 주문이 재고를 바꾸지 못하게 한다
    const { rows } = await db.query<{ stock: number }>(
      "SELECT stock FROM perfumes WHERE id = $1 FOR UPDATE",
      [id],
    );
    if (!rows[0]) throw new ProductError("상품을 찾을 수 없습니다.");

    // 재고 칸을 고치지 않았으면 그사이 주문으로 줄어든 값을 그대로 둔다
    const current = rows[0].stock;
    const stockEdited = value.stock !== loadedStock;
    if (stockEdited && current !== loadedStock) {
      throw new ProductError(
        CHECK_INPUT,
        { stock: `수정하는 동안 재고가 ${current}개로 바뀌었어요. 확인하고 다시 저장해 주세요.` },
        current,
      );
    }

    await db.query(
      `UPDATE perfumes
          SET brand_id = $1, name = $2, description = $3, volume_ml = $4,
              top_notes = $5, middle_notes = $6, base_notes = $7,
              scent_families = $8, seasons = $9, longevity = $10, image_url = $11,
              price = $12, status = $13, is_recommended = $14,
              suits = $15, moods = $16, occasions = $17, stock = $18
        WHERE id = $19`,
      [...columns(value, brandId), stockEdited ? value.stock : current, id],
    );
    return id;
  });
}

/** 등록·수정 SQL 의 $1 ~ $17 순서 */
const columns = (value: ProductInput, brandId: number) => [
  brandId,
  value.name,
  value.description,
  value.volume_ml,
  value.top_notes,
  value.middle_notes,
  value.base_notes,
  value.scent_families,
  value.seasons,
  value.longevity,
  value.image_url,
  value.price,
  value.status,
  value.is_recommended,
  value.suits,
  value.moods,
  value.occasions,
];

/** 등록과 수정이 같이 쓰는 순서: 검사, 브랜드, 중복·추천 확인, 저장. 실패하면 모두 되돌린다. */
async function save(
  form: FormData,
  id: number, // 새 상품이면 0
  write: (db: PoolClient, value: ProductInput, brandId: number) => Promise<number>,
): Promise<SaveProductResult> {
  const parsed = parseProduct(form, IMAGE_HOSTS);
  if (!parsed.ok) return { ok: false, message: CHECK_INPUT, errors: parsed.errors };
  const { value } = parsed;

  let savedId: number;
  try {
    const db = await pool.connect();
    let discard = false;
    try {
      await db.query("BEGIN");
      const brandId = value.brand_id ?? (await findOrAddBrand(db, value.new_brand));

      const { rows } = await db.query<{ duplicated: boolean; recommended: number }>(
        `SELECT EXISTS (SELECT 1 FROM perfumes
                         WHERE brand_id = $1 AND lower(name) = lower($2)
                           AND volume_ml = $3 AND id <> $4) AS duplicated,
                (SELECT COUNT(*)::int FROM perfumes
                  WHERE is_recommended AND status <> 'HIDDEN' AND id <> $4) AS recommended`,
        [brandId, value.name, value.volume_ml, id],
      );
      if (rows[0].duplicated) {
        throw new ProductError(CHECK_INPUT, {
          name: "같은 브랜드에 이름과 용량이 같은 상품이 이미 있어요.",
        });
      }
      // 숨긴 상품은 메인에 나오지 않으므로 세지 않는다
      const showsOnHome = value.is_recommended && value.status !== "HIDDEN";
      if (showsOnHome && rows[0].recommended >= RECOMMENDED_MAX) {
        throw new ProductError(CHECK_INPUT, {
          is_recommended: `추천 상품은 ${RECOMMENDED_MAX}개까지예요. 다른 상품의 추천을 먼저 꺼 주세요.`,
        });
      }

      savedId = await write(db, value, brandId);
      await db.query("COMMIT");
    } catch (error) {
      try {
        await db.query("ROLLBACK");
      } catch {
        discard = true;
      }
      throw error;
    } finally {
      db.release(discard);
    }
  } catch (error) {
    if (error instanceof ProductError) {
      const { message, errors, currentStock } = error;
      return { ok: false, message, errors, currentStock };
    }
    console.error("상품 저장 실패", error);
    return { ok: false, message: "저장하지 못했습니다. 잠시 후 다시 시도해 주세요." };
  }

  // 메인 · 목록 · 검색 · 상세가 모두 이 이름의 캐시를 쓴다
  updateTag(PERFUMES_TAG);
  return { ok: true, id: savedId };
}

/** 같은 이름의 브랜드가 있으면 그 브랜드를 쓴다 (대소문자 무시) */
async function findOrAddBrand(db: PoolClient, name: string) {
  const find = () =>
    db.query<{ id: number }>(
      "SELECT id FROM brands WHERE lower(name) = lower($1) ORDER BY id LIMIT 1",
      [name],
    );

  const found = await find();
  if (found.rows[0]) return found.rows[0].id;
  const added = await db.query<{ id: number }>(
    "INSERT INTO brands (name) VALUES ($1) ON CONFLICT (name) DO NOTHING RETURNING id",
    [name],
  );
  // 다른 관리자가 방금 같은 브랜드를 추가했으면 추가되지 않으므로 다시 찾는다
  return (added.rows[0] ?? (await find()).rows[0]).id;
}
