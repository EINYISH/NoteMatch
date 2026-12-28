import ScentLoading from "@/components/ui/ScentLoading";
import Link from "next/link";
import { Suspense } from "react";
import shop from "@/components/ui/Shop.module.css";
import { getMyOrders } from "@/lib/member";
import styles from "../mypage.module.css";

async function OrderList() {
  const orders = await getMyOrders();

  const statusLabels = {
    PAID: "결제완료",
    SHIPPING: "배송중",
    DELIVERED: "배송완료",
    CANCELLED: "주문취소",
  };

  return (
    <section>
      <h2 className={`${shop.subtitle} ${styles.heading}`}>주문 내역</h2>

      <div className={styles.scroll}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>주문번호</th>
              <th>주문일</th>
              <th>상품</th>
              <th>금액</th>
              <th>상태</th>
              <th>상세</th>
            </tr>
          </thead>

          <tbody>
            {orders.length === 0 ? (
              <tr>
                <td colSpan={6} className={styles.none}>
                  주문 내역이 없습니다.
                </td>
              </tr>
            ) : (
              orders.map((order) => (
                <tr key={order.id}>
                  <td>{order.order_number}</td>
                  <td>
                    {order.created_at.toLocaleDateString("ko-KR", {
                      timeZone: "Asia/Seoul",
                    })}
                  </td>
                  <td className={styles.product}>{order.perfume_names ?? "-"}</td>
                  <td className={styles.amount}>
                    {order.total_price.toLocaleString("ko-KR")}원
                  </td>
                  <td>
                    <span className={styles.status}>
                      {statusLabels[order.status] ?? order.status}
                    </span>
                  </td>
                  <td>
                    <Link
                      href={`/mypage/orders/${order.id}`}
                      className={`${shop.button} ${shop.small}`}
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
    </section>
  );
}
export default function OrderPage() {
  return (
    <Suspense fallback={<ScentLoading label="주문 내역을 불러오는 중이에요" />}>
      <OrderList />
    </Suspense>
  );
}
