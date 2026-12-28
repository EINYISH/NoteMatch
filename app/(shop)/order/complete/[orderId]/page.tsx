// 4.3 주문 완료 (/order/complete/:orderId · 회원만, 본인 주문만)
import ScentLoading from "@/components/ui/ScentLoading";
import { Suspense } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { pool } from "@/lib/db";
import { getUserId } from "@/lib/session";
import { won } from "../../order-utils";

const STATUS_LABEL: Record<string, string> = {
  PAID: "결제 완료",
  SHIPPING: "배송 중",
  DELIVERED: "배송 완료",
  CANCELLED: "주문 취소",
};

export default function Page({
  params,
}: {
  params: Promise<{ orderId: string }>;
}) {
  return (
    <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-7 px-10 pb-12 pt-8">
      <Suspense
        fallback={<ScentLoading label="주문을 확인하는 중이에요" />}
      >
        <OrderComplete params={params} />
      </Suspense>
    </div>
  );
}

async function OrderComplete({
  params,
}: {
  params: Promise<{ orderId: string }>;
}) {
  const { orderId } = await params;
  const userId = await getUserId();
  if (!userId) redirect(`/login?next=/order/complete/${orderId}`);

  const id = Number(orderId);
  if (!Number.isInteger(id)) notFound();

  // 본인 주문만 보여요. 다른 사람 주문번호면 404.
  const { rows } = await pool.query<{
    order_number: string;
    status: string;
    total_price: number;
    recipient_name: string;
    recipient_phone: string;
    shipping_address: string;
  }>(
    `SELECT order_number, status, total_price,
            recipient_name, recipient_phone, shipping_address
       FROM orders
      WHERE id = $1 AND user_id = $2`,
    [id, userId],
  );
  const order = rows[0];
  if (!order) notFound();

  // 주문 당시 이름 · 가격 (order_items 에 따로 저장한 값)
  const { rows: items } = await pool.query<{
    id: number;
    perfume_name: string;
    unit_price: number;
    quantity: number;
  }>(
    `SELECT id, perfume_name, unit_price, quantity
       FROM order_items
      WHERE order_id = $1
      ORDER BY id`,
    [id],
  );

  return (
    <>
      {/* 1. 완료 안내 · 주문번호 */}
      <div className="flex flex-col items-center gap-3 text-center">
        <svg
          width="72"
          height="72"
          viewBox="0 0 72 72"
          role="img"
          aria-label="완료"
        >
          <circle
            cx="36"
            cy="36"
            r="33"
            fill="none"
            stroke="#111"
            strokeWidth="3"
          />
          <path
            d="M21 37l11 11 20-23"
            fill="none"
            stroke="#111"
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <h1 className="text-[26px] font-bold">주문이 완료됐어요</h1>
        <span className="text-sm text-gray-600">
          주문번호 <strong className="text-black">{order.order_number}</strong>
        </span>
      </div>

      {/* 2. 주문 요약 */}
      <div className="mx-auto flex w-full max-w-[520px] flex-col gap-4 rounded-lg border-[1.5px] border-gray-800 p-5">
        <strong>주문 요약</strong>
        <dl className="grid grid-cols-[80px_1fr] gap-x-6 gap-y-3 text-sm">
          <dt className="text-gray-600">주문 상품</dt>
          <dd>
            <ul className="flex flex-col gap-1">
              {items.map((i) => (
                <li key={i.id} className="flex justify-between gap-3">
                  <span>
                    {i.perfume_name} × {i.quantity}
                  </span>
                  <span className="shrink-0">
                    {won(i.unit_price * i.quantity)}
                  </span>
                </li>
              ))}
            </ul>
          </dd>
          <dt className="text-gray-600">결제 금액</dt>
          <dd className="font-bold">{won(order.total_price)}</dd>
          <dt className="text-gray-600">받는 사람</dt>
          <dd>
            {order.recipient_name} · {order.recipient_phone}
          </dd>
          <dt className="text-gray-600">배송지</dt>
          <dd>{order.shipping_address}</dd>
          <dt className="text-gray-600">주문 상태</dt>
          <dd>{STATUS_LABEL[order.status] ?? order.status}</dd>
        </dl>
      </div>

      {/* 3. 다음 행동 */}
      <div className="flex flex-wrap justify-center gap-3">
        <Link
          href="/mypage/orders"
          className="inline-flex min-h-[52px] min-w-[200px] items-center justify-center rounded-md border-2 border-black font-semibold"
        >
          주문 내역 보기
        </Link>
        <Link
          href="/"
          className="inline-flex min-h-[52px] min-w-[200px] items-center justify-center rounded-md border-2 border-black bg-black font-semibold text-white"
        >
          쇼핑 계속하기
        </Link>
      </div>
    </>
  );
}
