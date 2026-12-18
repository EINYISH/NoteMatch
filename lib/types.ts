export type UserRole = "user" | "admin";

export type ProductStatus = "on_sale" | "stopped";

export type OrderStatus =
  | "paid"
  | "preparing"
  | "shipping"
  | "delivered"
  | "cancelled";

export type User = {
  id: number;
  email: string;
  password_hash: string;
  name: string;
  phone: string;
  address: string;
  role: UserRole;
  created_at: Date;
  updated_at: Date;
};

export type PublicUser = Omit<User, "password_hash">;

export type Category = {
  id: number;
  name: string;
  sort_order: number;
};

export type Product = {
  id: number;
  category_id: number;
  name: string;
  price: number;
  stock: number;
  status: ProductStatus;
  image_url: string;
  description: string;
  created_at: Date;
  updated_at: Date;
};

export type CartItem = {
  id: number;
  user_id: number;
  product_id: number;
  quantity: number;
};

export type Order = {
  id: number;
  order_no: string;
  user_id: number;
  status: OrderStatus;
  total_amount: number;
  ordered_name: string;
  recipient_phone: string;
  shipping_address: string;
  created_at: Date;
};

export type OrderItem = {
  id: number;
  order_id: number;
  product_id: number;
  product_name: string;
  category_name: string;
  unit_price: number;
  quantity: number;
};
