import Link from "next/link";
import { notFound } from "next/navigation";
import { getMyOrderDetail } from "@/lib/member";

export default async function OrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const detail = await getMyOrderDetail(id);

  if (!detail) {
    notFound();
  }

  const { order, items } = detail;

  const statusLabels = {
    PAID: "결제완료",
    SHIPPING: "배송중",
    DELIVERED: "배송완료",
    CANCELLED: "주문취소",
  };

  return (
    <main>
      <Link
        href="/mypage/orders"
        className="mb-4 inline-block text-sm text-gray-600 underline"
      >
        ← 주문 내역
      </Link>

      <h2 className="mb-4 text-2xl font-bold">주문 상세</h2>

      <p className="text-sm text-gray-600">
        주문번호 {order.order_number} ·{" "}
        {statusLabels[order.status] ?? order.status}
      </p>

      <section className="mt-6">
        <h3 className="mb-3 font-bold">주문 상품</h3>

        <table className="w-full text-left text-sm">
          <thead className="bg-gray-100">
            <tr>
              <th className="p-3">상품</th>
              <th className="p-3">수량</th>
              <th className="p-3">금액</th>
            </tr>
          </thead>

          <tbody>
            {items.map((item) => (
              <tr key={item.id} className="border-b border-gray-300">
                <td className="p-3">{item.perfume_name}</td>
                <td className="p-3">{item.quantity}</td>
                <td className="p-3">
                  {(item.unit_price * item.quantity).toLocaleString("ko-KR")}원
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="mt-6 rounded-lg border border-gray-300 p-5">
        <dl className="grid grid-cols-[1fr_2fr] gap-y-3 text-sm">
          <dt>결제 금액</dt>
          <dd>{order.total_price.toLocaleString("ko-KR")}원</dd>

          <dt>받는 사람</dt>
          <dd>{order.recipient_name}</dd>

          <dt>배송지</dt>
          <dd>{order.shipping_address}</dd>

          <dt>연락처</dt>
          <dd>{order.recipient_phone}</dd>

          <dt>주문 상태</dt>
          <dd>{statusLabels[order.status] ?? order.status}</dd>
        </dl>
      </section>
    </main>
  );
}
