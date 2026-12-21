// 주문서 · 모의 결제 · 주문 완료가 함께 쓰는 타입과 계산

// 주문서에 보여 줄 장바구니 상품 (cart_items + perfumes + brands)
export type OrderLine = {
  cartItemId: number;
  perfumeId: number;
  name: string;
  brandName: string;
  volumeMl: number;
  imageUrl: string | null;
  price: number;
  quantity: number;
  stock: number;
  status: "ON_SALE" | "SOLD_OUT" | "HIDDEN";
};

// 회원 정보로 미리 채울 배송지 (users)
export type ShippingDefaults = {
  name: string;
  phone: string;
  address: string;
};

// 결제하기 결과 (실패했을 때만 돌아와요. 성공하면 주문 완료로 이동해요)
export type PlaceOrderResult = { ok: false; message: string };

// 상품 합계 20만 원 이상이면 배송비 무료, 아니면 3,000원
export const FREE_SHIPPING_MIN = 200_000;
export const SHIPPING_FEE = 3_000;

export function calcAmounts(lines: { price: number; quantity: number }[]) {
  const subtotal = lines.reduce((sum, l) => sum + l.price * l.quantity, 0);
  const shipping =
    subtotal === 0 || subtotal >= FREE_SHIPPING_MIN ? 0 : SHIPPING_FEE;
  return { subtotal, shipping, total: subtotal + shipping };
}

export const won = (n: number) => n.toLocaleString("ko-KR") + "원";

export const PHONE_RE = /^01[0-9]-?\d{3,4}-?\d{4}$/;
