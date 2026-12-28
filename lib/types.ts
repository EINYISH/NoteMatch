export type PerfumeStatus = "ON_SALE" | "SOLD_OUT" | "HIDDEN";
export type OrderStatus = "PAID" | "SHIPPING" | "DELIVERED" | "CANCELLED";
export type UserRole = "user" | "admin";
export type Brand = { id: number; name: string };
/** 듀프인지 아닌지. 기준은 lib/similarity.ts 의 isDupe */
export type PerfumeKind = "original" | "dupe";

export type Profiles = {
  email: string;
  name: string;
  phone: string;
  address: string;
  role: UserRole;
  created_at: Date;
  deleted_at: Date;
};

export type Perfume = {
  id: number;
  brand_id: number;
  name: string;
  description: string | null;
  volume_ml: number;
  top_notes: string[];
  middle_notes: string[];
  base_notes: string[];
  scent_families: string[];
  seasons: string[];
  longevity: string;
  /** 어울리는 사람 한 줄. 선택지는 lib/validators.ts 의 MOODS, OCCASIONS */
  suits: string | null;
  moods: string[];
  occasions: string[];
  image_url: string | null;
  cutout_image_url: string | null;
  price: number;
  stock: number;
  status: PerfumeStatus;
  is_recommended: boolean;
  created_at: Date;
};

export type PerfumeCardItem = Pick<
  Perfume,
  "id" | "name" | "price" | "image_url" | "status"
> & { brand_name: string };

/** 메인, 목록, 검색 결과 카드: 누끼 사진과 노트까지 보여 준다 */
export type PerfumeListItem = PerfumeCardItem &
  Pick<
    Perfume,
    "cutout_image_url" | "scent_families" | "top_notes" | "middle_notes" | "base_notes"
  >;

/** 듀프 비교: 용량당 가격까지 견준다. 추천 여부는 메인의 향별 추천에 쓴다 */
export type DupeItem = PerfumeListItem & Pick<Perfume, "volume_ml" | "is_recommended">;

/** 브랜드 기획전: 카드 정보에 향수 안내를 더한다 */
export type ExhibitionPerfume = PerfumeListItem &
  Pick<
    Perfume,
    "brand_id" | "volume_ml" | "suits" | "moods" | "occasions" | "seasons" | "longevity"
  >;

export type CartItem = {
  id: number;
  user_id: string; // profiles.id (Supabase 계정 UUID)
  perfume_id: number;
  quantity: number;
  created_at: Date;
};

// id는 장바구니 행 번호이고, perfume_id는 향수 번호다.
export type CartLine = Pick<CartItem, "id" | "perfume_id" | "quantity"> &
  Omit<PerfumeCardItem, "id"> &
  Pick<Perfume, "description" | "volume_ml" | "stock">;

export type Order = {
  id: number;
  order_number: string;
  user_id: string; // profiles.id (Supabase 계정 UUID)
  status: OrderStatus;
  total_price: number;
  recipient_name: string;
  recipient_phone: string;
  shipping_address: string;
  created_at: Date;
};

export type OrderItem = {
  id: number;
  order_id: number;
  perfume_id: number;
  perfume_name: string;
  unit_price: number;
  quantity: number;
};

export type Profile = {
  id: string;
  email: string;
  name: string | null;
  phone: string | null;
  address: string | null;
  role: UserRole;
  created_at: Date;
  deleted_at: Date | null;
};

/** 헤더 브랜드 메뉴의 한 줄 */
export type BrandItem = {
  id: number;
  name: string;
  /** 숨김을 뺀 향수 개수 */
  count: number;
};
