// 회원의 향 취향. 가입 화면과 마이페이지가 같은 선택지를 쓴다.
// 따로 표를 만들지 않고 Supabase 계정의 user_metadata.taste 에 저장한다.
import { SCENT_FAMILIES, SEASONS } from "@/lib/validators";

/** 취향 테스트(questions.ts)와 추천(lib/quiz.ts)이 쓰는 값과 같다 */
export const PRICE_RANGES = ["5만원 미만", "5만원 이상 ~ 15만원 미만", "15만원 이상"];

export type Taste = {
  scents: string[];
  seasons: string[];
  /** 고르지 않았으면 null */
  price: string | null;
};

export const EMPTY_TASTE: Taste = { scents: [], seasons: [], price: null };

const pick = (allowed: string[], value: unknown) =>
  Array.isArray(value) ? allowed.filter((item) => value.includes(item)) : [];

/** 저장된 값을 읽는다. user_metadata 는 회원이 직접 바꿀 수 있어서 선택지에 있는 값만 남긴다 */
export function readTaste(value: unknown): Taste {
  const raw = (value ?? {}) as Record<string, unknown>;
  return {
    scents: pick(SCENT_FAMILIES, raw.scents),
    seasons: pick(SEASONS, raw.seasons),
    price: PRICE_RANGES.find((range) => range === raw.price) ?? null,
  };
}

/** 폼에서 고른 값을 읽는다 */
export function parseTaste(form: FormData): Taste {
  return readTaste({
    scents: form.getAll("scents"),
    seasons: form.getAll("seasons"),
    price: form.get("price"),
  });
}

export function hasTaste(taste: Taste) {
  return taste.scents.length > 0 || taste.seasons.length > 0 || taste.price !== null;
}
