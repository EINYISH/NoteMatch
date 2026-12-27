// 입력값 검사. 화면과 서버가 같은 선택지와 규칙을 쓰도록 여기에 모아 둔다.
import type { Perfume, PerfumeStatus } from "@/lib/types";

/** 지속력 선택지: DB에 들어 있는 값 그대로, 긴 순서 */
export const LONGEVITIES = [
  "매우 좋음 (8~10시간)",
  "매우 좋음 (7~9시간)",
  "좋음 (6~8시간)",
  "보통 (5~6시간)",
  "보통 (4~6시간)",
  "보통 (4~5시간)",
  "보통 (3~5시간)",
  "약함 (2~4시간)",
];
export const SEASONS = ["봄", "여름", "가을", "겨울"];
/** 상세의 분위기, 장소·상황 선택지. DB에 들어 있는 값 그대로 */
export const MOODS = [
  "여성적인", "남성적인", "중성적인", "고급스러운", "세련된", "우아한",
  "로맨틱한", "사랑스러운", "관능적인", "신비로운", "개성 있는", "활기찬",
  "달콤한", "포근한", "차분한", "깨끗한", "상쾌한", "자연스러운",
];
export const OCCASIONS = [
  "데일리", "출근", "학교", "데이트", "주말 나들이", "여행", "산책",
  "카페·전시", "운동 후", "집에서 쉴 때", "저녁 모임", "연말 모임",
  "격식 있는 자리", "결혼식 하객",
];
/** 어울리는 사람: 상세에서 한두 줄에 들어가는 길이 */
export const SUITS_MAX = 60;
export const SCENT_FAMILIES = [
  "플로럴",
  "우디",
  "프레시·머스크",
  "구르망",
  "시트러스",
  "프루티",
  "그린",
];
export const PERFUME_STATUS_LABEL: Record<PerfumeStatus, string> = {
  ON_SALE: "판매중",
  SOLD_OUT: "품절",
  HIDDEN: "숨김",
};
/** 메인 화면에 보이는 추천 상품 수 */
export const RECOMMENDED_MAX = 4;

const INT_MAX = 2_147_483_647;
const NOTE_MAX = 30;

export type ProductInput = Omit<Perfume, "id" | "created_at" | "brand_id" | "cutout_image_url"> & {
  /** 기존 브랜드를 고르면 번호, 새 브랜드를 적으면 null */
  brand_id: number | null;
  new_brand: string;
};
export type ProductErrors = Partial<Record<keyof ProductInput, string>>;

const oneLine = (text: string) => text.trim().replace(/\s+/g, " ");

/** 쉼표로 적은 노트를 배열로: 앞뒤 공백, 빈 칸, 중복을 없앤다 */
export function splitNotes(text: string) {
  return [...new Set(text.split(",").map(oneLine).filter(Boolean))];
}

/** 이미지 주소 오류 문구. 비어 있거나 올바르면 undefined */
export function imageUrlError(url: string, hosts: string[]) {
  if (!url) return undefined;
  if (url.length > 500) return "이미지 주소는 500자까지 넣을 수 있어요.";
  const parsed = URL.canParse(url) ? new URL(url) : null;
  if (parsed?.protocol !== "https:") {
    return "https:// 로 시작하는 이미지 주소를 넣어 주세요.";
  }
  // 허용하지 않은 사이트의 이미지는 상품이 보이는 모든 화면에서 오류를 낸다
  if (!hosts.includes(parsed.hostname)) {
    return `등록된 이미지 사이트만 쓸 수 있어요: ${hosts.join(", ")}`;
  }
  return undefined;
}

/** 상품 등록·수정 폼 검사. 오류가 하나라도 있으면 저장할 값을 주지 않는다. */
export function parseProduct(
  form: FormData,
  imageHosts: string[],
): { ok: true; value: ProductInput } | { ok: false; errors: ProductErrors } {
  const errors: ProductErrors = {};
  const text = (key: keyof ProductInput) => String(form.get(key) ?? "").trim();
  const checked = (key: keyof ProductInput, allowed: string[]) => {
    const picked = form.getAll(key);
    return allowed.filter((value) => picked.includes(value));
  };
  // "212,000" 처럼 쉼표를 넣어도 받는다
  const int = (key: "volume_ml" | "price" | "stock", label: string, min: number) => {
    const raw = text(key).replaceAll(",", "");
    const value = Number(raw);
    if (!/^\d+$/.test(raw) || value < min) {
      errors[key] = `${label} ${min} 이상의 숫자로 넣어 주세요.`;
    } else if (value > INT_MAX) errors[key] = `${label} 너무 커요.`;
    return value;
  };

  const name = oneLine(text("name"));
  if (!name) errors.name = "상품명을 입력해 주세요.";
  else if (name.length > 100) errors.name = "상품명은 100자까지 넣을 수 있어요.";

  // 폼은 브랜드 선택 칸과 새 브랜드 칸 중 하나만 보낸다
  const addingBrand = form.has("new_brand");
  const new_brand = oneLine(text("new_brand"));
  const brandId = Number(text("brand_id"));
  if (addingBrand) {
    if (!new_brand) errors.new_brand = "새 브랜드 이름을 입력해 주세요.";
    else if (new_brand.length > 50) {
      errors.new_brand = "브랜드 이름은 50자까지 넣을 수 있어요.";
    }
  } else if (!Number.isInteger(brandId) || brandId < 1 || brandId > INT_MAX) {
    errors.brand_id = "브랜드를 골라 주세요.";
  }

  const volume_ml = int("volume_ml", "용량은", 1);
  const price = int("price", "가격은", 0);
  const stock = int("stock", "재고는", 0);

  const longevity = text("longevity");
  if (!LONGEVITIES.includes(longevity)) errors.longevity = "지속력을 골라 주세요.";

  const status = text("status") as PerfumeStatus;
  if (!Object.hasOwn(PERFUME_STATUS_LABEL, status)) {
    errors.status = "판매 상태를 골라 주세요.";
  }

  const notes = (key: "top_notes" | "middle_notes" | "base_notes") => {
    const result = splitNotes(text(key));
    if (result.some((note) => note.length > NOTE_MAX)) {
      errors[key] = `노트 하나는 ${NOTE_MAX}자까지예요. 쉼표로 나눴는지 확인해 주세요.`;
    }
    return result;
  };
  const top_notes = notes("top_notes");
  const middle_notes = notes("middle_notes");
  const base_notes = notes("base_notes");
  // 미들 노트만 아는 향수도 있어서 셋 중 하나만 있으면 된다
  if (top_notes.length + middle_notes.length + base_notes.length === 0) {
    errors.top_notes = "탑 · 미들 · 베이스 중 하나에는 노트를 넣어 주세요.";
  }

  const image_url = text("image_url");
  const imageError = imageUrlError(image_url, imageHosts);
  if (imageError) errors.image_url = imageError;

  const description = text("description").replaceAll("\r\n", "\n");
  if (description.length > 2000) {
    errors.description = "설명은 2,000자까지 넣을 수 있어요.";
  }

  const suits = oneLine(text("suits"));
  if (suits.length > SUITS_MAX) errors.suits = `${SUITS_MAX}자까지 넣을 수 있어요.`;

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return {
    ok: true,
    value: {
      name,
      brand_id: addingBrand ? null : brandId,
      new_brand,
      description: description || null,
      volume_ml,
      top_notes,
      middle_notes,
      base_notes,
      scent_families: checked("scent_families", SCENT_FAMILIES),
      seasons: checked("seasons", SEASONS),
      longevity,
      suits: suits || null,
      moods: checked("moods", MOODS),
      occasions: checked("occasions", OCCASIONS),
      image_url: image_url || null,
      price,
      stock,
      status,
      is_recommended: form.has("is_recommended"),
    },
  };
}
