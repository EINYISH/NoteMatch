import Link from "next/link";
import { Suspense } from "react";
import { getMyOrders } from "@/lib/member";
async function OrderList() {
  const orders = await getMyOrders();

  const statusLabels = {
    PAID: "결제완료",
    SHIPPING: "배송중",
    DELIVERED: "배송완료",
    CANCELLED: "주문취소",
  };

  return (
    <main>
      <h2 className="mb-6 text-2xl font-bold">주문 내역</h2>

      <div className="overflow-x-auto">
        <table className="w-full whitespace-nowrap text-left text-sm">
          <thead className="bg-gray-100 text-gray-900">
            <tr>
              <th className="p-3">주문번호</th>
              <th className="p-3">주문일</th>
              <th className="p-3">상품</th>
              <th className="p-3">금액</th>
              <th className="p-3">상태</th>
              <th className="p-3">상세</th>
            </tr>
          </thead>

          <tbody>
            {orders.length === 0 ? (
              <tr>
                <td colSpan={6} className="p-8 text-center text-gray-500">
                  주문 내역이 없습니다.
                </td>
              </tr>
            ) : (
              orders.map((order) => (
                <tr key={order.id} className="border-b border-gray-300">
                  <td className="p-3">{order.order_number}</td>
                  <td className="p-3">
                    {order.created_at.toLocaleDateString("ko-KR", {
                      timeZone: "Asia/Seoul",
                    })}
                  </td>
                  <td className="p-3">{order.perfume_names ?? "-"}</td>
                  <td className="p-3">
                    {order.total_price.toLocaleString("ko-KR")}원
                  </td>
                  <td className="p-3">
                    {statusLabels[order.status] ?? order.status}
                  </td>
                  <td className="p-3">
                    <Link
                      href={`/mypage/orders/${order.id}`}
                      className="rounded-lg border border-gray-300 px-3 py-2 hover:bg-gray-100"
                    >
                      상세보기
                    </Link>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </main>
  );
}
export default function OrderPage() {
  return (
    <Suspense fallback={<p>주문 내역을 불러오는 중...</p>}>
      <OrderList />
    </Suspense>
  );
}
