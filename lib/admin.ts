// 관리자 화면용 조회. 항상 최신 값을 보여 주려고 캐시하지 않는다.
// 권한은 확인하지 않는다. 부르는 페이지가 먼저 requireAdmin() 을 불러야 한다.
import "server-only";
import { pool } from "@/lib/db";
import type { OrderStatus, Perfume, PerfumeCardItem, UserRole } from "@/lib/types";

const PAGE_SIZE = 10;

/** 상품 목록 필터. 재고 없음: 재고가 0인데 아직 판매중인 상품 */
const FILTER_SQL = {
  all: "true",
  no_stock: "p.stock = 0 AND p.status = 'ON_SALE'",
  sold_out: "p.status = 'SOLD_OUT'",
  hidden: "p.status = 'HIDDEN'",
} as const;

export type AdminPerfumeFilter = keyof typeof FILTER_SQL;
export type AdminPerfume = PerfumeCardItem & Pick<Perfume, "cutout_image_url" | "stock">;

// LIKE 대신 strpos: 검색어의 %, _ 를 글자 그대로 찾는다
const FROM_PERFUMES = `
  FROM perfumes p
  JOIN brands b ON b.id = p.brand_id
  WHERE ($1::text = ''
         OR strpos(lower(p.name), lower($1)) > 0
         OR strpos(lower(b.name), lower($1)) > 0)`;

export async function getAdminPerfumes(f: {
  q: string;
  filter: AdminPerfumeFilter;
  page: number;
}) {
  const {
    rows: [counts],
  } = await pool.query<Record<AdminPerfumeFilter, number>>(
    `SELECT COUNT(*)::int AS "all",
            (COUNT(*) FILTER (WHERE ${FILTER_SQL.no_stock}))::int AS no_stock,
            (COUNT(*) FILTER (WHERE ${FILTER_SQL.sold_out}))::int AS sold_out,
            (COUNT(*) FILTER (WHERE ${FILTER_SQL.hidden}))::int AS hidden
     ${FROM_PERFUMES}`,
    [f.q],
  );

  // 숨김이나 삭제로 마지막 쪽이 비면 그 앞 쪽을 보여 준다
  const totalPages = Math.max(1, Math.ceil(counts[f.filter] / PAGE_SIZE));
  const page = Math.min(f.page, totalPages);

  const { rows } = await pool.query<
    Omit<AdminPerfume, "price"> & { price: string | number }
  >(
    `SELECT p.id, p.name, p.price, p.stock, p.image_url, p.cutout_image_url, p.status,
            b.name AS brand_name
     ${FROM_PERFUMES} AND ${FILTER_SQL[f.filter]}
     ORDER BY p.created_at DESC, p.id DESC
     LIMIT $2 OFFSET $3`,
    [f.q, PAGE_SIZE, (page - 1) * PAGE_SIZE],
  );

  return {
    // pg 는 numeric 컬럼을 문자열로 주기도 해서 숫자로 맞춘다
    perfumes: rows.map((row): AdminPerfume => ({ ...row, price: Number(row.price) })),
    counts,
    page,
    totalPages,
  };
}

export type AdminMember = {
  id: string; // profiles.id (Supabase 계정 UUID)
  name: string;
  email: string;
  phone: string | null;
  role: UserRole;
  /** 가입일 (한국 시간, 예: 2026.12.23) */
  joined_on: string;
  withdrawn: boolean;
  order_count: number;
};

const MEMBER_COLUMNS = `
  m.id, m.name, m.email, m.phone, m.role,
  to_char(m.created_at AT TIME ZONE 'Asia/Seoul', 'YYYY.MM.DD') AS joined_on,
  m.deleted_at IS NOT NULL AS withdrawn`;

const FROM_MEMBERS = `
  FROM profiles m
  WHERE ($1::text = ''
         OR strpos(lower(m.name), lower($1)) > 0
         OR strpos(lower(m.email), lower($1)) > 0)`;

/** 회원 목록: 최근 가입순. 탈퇴한 회원도 포함한다. */
export async function getAdminMembers(f: { q: string; page: number }) {
  const {
    rows: [{ total }],
  } = await pool.query<{ total: number }>(
    `SELECT COUNT(*)::int AS total ${FROM_MEMBERS}`,
    [f.q],
  );

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(f.page, totalPages);

  const { rows: members } = await pool.query<AdminMember>(
    `SELECT ${MEMBER_COLUMNS},
            (SELECT COUNT(*) FROM orders o WHERE o.user_id = m.id)::int AS order_count
     ${FROM_MEMBERS}
     ORDER BY m.created_at DESC, m.id
     LIMIT $2 OFFSET $3`,
    [f.q, PAGE_SIZE, (page - 1) * PAGE_SIZE],
  );

  return { members, total, page, totalPages };
}

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  PAID: "결제완료",
  SHIPPING: "배송중",
  DELIVERED: "배송완료",
  CANCELLED: "취소",
};

export type AdminMemberDetail = Omit<AdminMember, "order_count"> & {
  address: string | null;
  orders: {
    id: number;
    order_number: string;
    /** 주문일 (한국 시간, 예: 2026.12.22) */
    ordered_on: string;
    total_price: number;
    status: OrderStatus;
  }[];
};

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

/** 회원 한 명과 그 회원의 모든 주문(최신순). 없는 회원이면 null */
export async function getAdminMember(id: string): Promise<AdminMemberDetail | null> {
  // uuid 가 아닌 값을 보내면 DB 가 오류를 낸다
  if (!UUID.test(id)) return null;

  const [members, orders] = await Promise.all([
    pool.query<Omit<AdminMemberDetail, "orders">>(
      `SELECT ${MEMBER_COLUMNS}, m.address FROM profiles m WHERE m.id = $1`,
      [id],
    ),
    pool.query<AdminMemberDetail["orders"][number]>(
      `SELECT o.id, o.order_number, o.total_price, o.status,
              to_char(o.created_at AT TIME ZONE 'Asia/Seoul', 'YYYY.MM.DD') AS ordered_on
       FROM orders o
       WHERE o.user_id = $1
       ORDER BY o.created_at DESC, o.id DESC`,
      [id],
    ),
  ]);

  const member = members.rows[0];
  return member ? { ...member, orders: orders.rows } : null;
}

export type AdminOrderFilter = "ALL" | OrderStatus;

export type AdminOrder = {
  id: number;
  order_number: string;
  /** 주문일 (한국 시간, 예: 2026.12.22) */
  ordered_on: string;
  member_name: string;
  total_price: number;
  status: OrderStatus;
};

/** 주문 목록: 최신순 */
export async function getAdminOrders(f: { status: AdminOrderFilter; page: number }) {
  const {
    rows: [counts],
  } = await pool.query<Record<AdminOrderFilter, number>>(
    `SELECT COUNT(*)::int AS "ALL",
            (COUNT(*) FILTER (WHERE status = 'PAID'))::int AS "PAID",
            (COUNT(*) FILTER (WHERE status = 'SHIPPING'))::int AS "SHIPPING",
            (COUNT(*) FILTER (WHERE status = 'DELIVERED'))::int AS "DELIVERED",
            (COUNT(*) FILTER (WHERE status = 'CANCELLED'))::int AS "CANCELLED"
     FROM orders`,
  );

  const totalPages = Math.max(1, Math.ceil(counts[f.status] / PAGE_SIZE));
  const page = Math.min(f.page, totalPages);

  const { rows: orders } = await pool.query<AdminOrder>(
    `SELECT o.id, o.order_number, o.total_price, o.status, m.name AS member_name,
            to_char(o.created_at AT TIME ZONE 'Asia/Seoul', 'YYYY.MM.DD') AS ordered_on
     FROM orders o
     JOIN profiles m ON m.id = o.user_id
     WHERE $1::text = 'ALL' OR o.status = $1
     ORDER BY o.created_at DESC, o.id DESC
     LIMIT $2 OFFSET $3`,
    [f.status, PAGE_SIZE, (page - 1) * PAGE_SIZE],
  );

  return { orders, counts, page, totalPages };
}

export type AdminOrderDetail = AdminOrder & {
  member_id: string;
  member_email: string;
  recipient_name: string;
  recipient_phone: string;
  shipping_address: string;
  items: { id: number; perfume_name: string; unit_price: number; quantity: number }[];
  /** 상품 합계 */
  subtotal: number;
  shipping: number;
};

/** 주문 한 건과 주문 상품. 이름과 가격은 주문 당시 값이다. 없는 주문이면 null */
export async function getAdminOrder(id: number): Promise<AdminOrderDetail | null> {
  if (!Number.isInteger(id) || id < 1 || id > 2_147_483_647) return null;

  const [orders, { rows: items }] = await Promise.all([
    pool.query<Omit<AdminOrderDetail, "items" | "subtotal" | "shipping">>(
      `SELECT o.id, o.order_number, o.total_price, o.status,
              o.recipient_name, o.recipient_phone, o.shipping_address,
              to_char(o.created_at AT TIME ZONE 'Asia/Seoul', 'YYYY.MM.DD') AS ordered_on,
              m.id AS member_id, m.name AS member_name, m.email AS member_email
       FROM orders o
       JOIN profiles m ON m.id = o.user_id
       WHERE o.id = $1`,
      [id],
    ),
    pool.query<AdminOrderDetail["items"][number]>(
      `SELECT id, perfume_name, unit_price, quantity
       FROM order_items WHERE order_id = $1 ORDER BY id`,
      [id],
    ),
  ]);

  const order = orders.rows[0];
  if (!order) return null;

  // 배송비는 따로 저장하지 않으므로 결제 금액에서 상품 합계를 뺀다
  const subtotal = items.reduce((sum, i) => sum + i.unit_price * i.quantity, 0);
  return { ...order, items, subtotal, shipping: order.total_price - subtotal };
}

/** 하루치 주문. day 는 한국 시간 날짜 (예: 2026.12.22) */
export type DailySales = { day: string; orders: number; sales: number };
export type BrandSales = { name: string; count: number };
/** 향조(상품 목록의 카테고리)별 판매 수량. 향조가 여러 개면 나눠 세므로 소수일 수 있다 */
export type FamilySales = { name: string; count: number };

const TOP_BRANDS = 5;

/** 대시보드 집계. 주문 수, 매출, 판매 수량은 모두 취소한 주문을 뺀 값이다. */
export async function getAdminDashboard() {
  const [totals, daily, brands, families] = await Promise.all([
    // 합계는 pg 가 문자열로 주는 bigint 라서 float8 로 바꿔 숫자로 받는다
    pool.query<{
      members: number;
      admins: number;
      perfumes: number;
      no_stock: number;
      orders: number;
      sales: number;
    }>(
      `SELECT
         (SELECT COUNT(*) FROM profiles WHERE deleted_at IS NULL)::int AS members,
         (SELECT COUNT(*) FROM profiles WHERE deleted_at IS NULL AND role = 'admin')::int AS admins,
         (SELECT COUNT(*) FROM perfumes)::int AS perfumes,
         (SELECT COUNT(*) FROM perfumes p WHERE ${FILTER_SQL.no_stock})::int AS no_stock,
         (SELECT COUNT(*) FROM orders WHERE status <> 'CANCELLED')::int AS orders,
         (SELECT COALESCE(SUM(total_price), 0) FROM orders WHERE status <> 'CANCELLED')::float8 AS sales`,
    ),
    // 주문이 없는 날도 0 으로 나오게 최근 7일 날짜를 먼저 만든다. 마지막 줄이 오늘이다
    pool.query<DailySales>(
      `SELECT to_char(d.day, 'YYYY.MM.DD') AS day,
              COUNT(o.id)::int AS orders,
              COALESCE(SUM(o.total_price), 0)::float8 AS sales
       FROM generate_series(
              (now() AT TIME ZONE 'Asia/Seoul')::date - 6,
              (now() AT TIME ZONE 'Asia/Seoul')::date,
              interval '1 day') AS d(day)
       LEFT JOIN orders o
         ON (o.created_at AT TIME ZONE 'Asia/Seoul')::date = d.day::date
        AND o.status <> 'CANCELLED'
       GROUP BY d.day
       ORDER BY d.day`,
    ),
    pool.query<BrandSales>(
      `SELECT b.name, SUM(i.quantity)::int AS count
       FROM order_items i
       JOIN orders o ON o.id = i.order_id
       JOIN perfumes p ON p.id = i.perfume_id
       JOIN brands b ON b.id = p.brand_id
       WHERE o.status <> 'CANCELLED'
       GROUP BY b.id, b.name
       ORDER BY count DESC, b.name`,
    ),
    // 향조가 두 개인 향수 1병은 향조마다 0.5병으로 세어, 모두 더하면 전체 판매 수량이 된다
    pool.query<FamilySales>(
      `SELECT COALESCE(f.name, '미분류') AS name,
              SUM(i.quantity::float8 / GREATEST(cardinality(p.scent_families), 1)) AS count
       FROM order_items i
       JOIN orders o ON o.id = i.order_id
       JOIN perfumes p ON p.id = i.perfume_id
       LEFT JOIN LATERAL unnest(p.scent_families) AS f(name) ON true
       WHERE o.status <> 'CANCELLED'
       GROUP BY 1
       ORDER BY count DESC, name`,
    ),
  ]);

  const top = brands.rows.slice(0, TOP_BRANDS);
  const rest = brands.rows.slice(TOP_BRANDS);
  if (rest.length > 0) {
    top.push({ name: "기타", count: rest.reduce((sum, b) => sum + b.count, 0) });
  }
  return { totals: totals.rows[0], daily: daily.rows, brands: top, families: families.rows };
}
