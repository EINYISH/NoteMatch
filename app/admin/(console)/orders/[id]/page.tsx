// 10.2 주문 상세 + 상태 변경
import OrderStatusForm from "@/components/admin/OrderStatusForm";
import { getAdminOrder, ORDER_STATUS_LABEL } from "@/lib/admin";
import { requireAdmin } from "@/lib/auth";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

export const metadata: Metadata = { title: "주문 상세" };

type Props = { params: Promise<{ id: string }> };

const won = (price: number) => `₩${price.toLocaleString("ko-KR")}`;

export default function Page({ params }: Props) {
  return (
    <>
      <Link
        href="/admin/orders"
        className="inline-flex min-h-11 items-center self-start underline underline-offset-4"
      >
        [뒤로] 주문 목록
      </Link>
      <h1 className="text-2xl font-bold">주문 상세</h1>
      <Suspense fallback={<p role="status">주문을 불러오는 중입니다.</p>}>
        <OrderDetail params={params} />
      </Suspense>
    </>
  );
}

async function OrderDetail({ params }: Props) {
  // 회원의 주문 정보를 읽으므로 반드시 조회보다 먼저 확인한다
  await requireAdmin();

  const order = await getAdminOrder(Number((await params).id));
  if (!order) notFound();

  return (
    <>
      <p className="text-gray-600">
        주문번호 {order.order_number} · {order.ordered_on}
      </p>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-bold">주문 상품</h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] border-collapse text-left text-[15px]">
            <thead className="border-b border-gray-400 bg-gray-100">
              <tr>
                <th scope="col" className="px-3 py-3">상품</th>
                <th scope="col" className="px-3 py-3 text-right">단가</th>
                <th scope="col" className="px-3 py-3 text-right">수량</th>
                <th scope="col" className="px-3 py-3 text-right">금액</th>
              </tr>
            </thead>
            <tbody>
              {order.items.map((item) => (
                <tr key={item.id} className="border-b border-gray-300">
                  <td className="px-3 py-3">{item.perfume_name}</td>
                  <td className="whitespace-nowrap px-3 py-3 text-right tabular-nums">
                    {won(item.unit_price)}
                  </td>
                  <td className="px-3 py-3 text-right tabular-nums">{item.quantity}</td>
                  <td className="whitespace-nowrap px-3 py-3 text-right tabular-nums">
                    {won(item.unit_price * item.quantity)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <InfoBox
          title="결제 금액"
          rows={[
            ["상품 합계", won(order.subtotal)],
            ["배송비", order.shipping === 0 ? "무료 (20만 원 이상)" : won(order.shipping)],
            ["결제 금액", <strong key="total">{won(order.total_price)}</strong>],
          ]}
        />
        <InfoBox
          title="주문자 · 배송지"
          rows={[
            [
              "주문자",
              <Link
                key="member"
                href={`/admin/members/${order.member_id}`}
                className="underline underline-offset-4"
              >
                {order.member_name} · {order.member_email}
              </Link>,
            ],
            ["받는 사람", order.recipient_name],
            ["연락처", order.recipient_phone],
            ["배송지", order.shipping_address],
          ]}
        />
      </div>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-bold">주문 상태</h2>
        <OrderStatusForm id={order.id} status={order.status} labels={ORDER_STATUS_LABEL} />
      </section>
    </>
  );
}

function InfoBox({ title, rows }: { title: string; rows: [string, React.ReactNode][] }) {
  return (
    <section className="flex flex-col gap-3 rounded border border-gray-300 p-6">
      <h2 className="text-lg font-bold">{title}</h2>
      <dl className="grid grid-cols-[80px_1fr] gap-x-6 gap-y-3 text-[15px]">
        {rows.map(([label, value]) => (
          <div key={label} className="contents">
            <dt className="text-gray-600">{label}</dt>
            <dd className="min-w-0 break-words">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
