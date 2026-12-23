export type UserRole = "user" | "admin";
export type PerfumeStatus = "ON_SALE" | "SOLD_OUT" | "HIDDEN";
export type OrderStatus = "PAID" | "SHIPPING" | "DELIVERED" | "CANCELLED";

export type User = {
  id: number;
  email: string;
  password: string; // 해시값 저장 컬럼
  name: string;
  phone: string | null;
  address: string | null;
  role: UserRole;
  created_at: Date;
  deleted_at: Date | null;
};
export type PublicUser = Omit<User, "password">;

export type Brand = { id: number; name: string };

export type Perfume = {
  id: number;
  brand_id: number;
  name: string;
  description: string | null;
  volume_ml: number;
  top_notes: string[];
  middle_notes: string[];
  base_notes: string[];
  seasons: string[];
  longevity: string;
  image_url: string | null;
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

export type CartItem = {
  id: number;
  user_id: number;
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
  user_id: number;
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
