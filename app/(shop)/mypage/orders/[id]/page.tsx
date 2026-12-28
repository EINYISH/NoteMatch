import Link from "next/link";
import { notFound } from "next/navigation";
import shop from "@/components/ui/Shop.module.css";
import { getMyOrderDetail } from "@/lib/member";
import styles from "../../mypage.module.css";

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
    <section>
      <Link
        href="/mypage/orders"
        className={styles.back}
      >
        ← 주문 내역
      </Link>

      <h2 className={`${shop.subtitle} ${styles.heading}`}>주문 상세</h2>

      <p className={styles.orderNumber}>
        주문번호 {order.order_number}
        <span className={styles.status}>
          {statusLabels[order.status] ?? order.status}
        </span>
      </p>

      <section className={styles.section}>
        <h3>주문 상품</h3>

        <table className={styles.table}>
          <thead>
            <tr>
              <th>상품</th>
              <th>수량</th>
              <th>금액</th>
            </tr>
          </thead>

          <tbody>
            {items.map((item) => (
              <tr key={item.id}>
                <td className={styles.product}>{item.perfume_name}</td>
                <td>{item.quantity}</td>
                <td className={styles.amount}>
                  {(item.unit_price * item.quantity).toLocaleString("ko-KR")}원
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className={`${shop.panel} ${styles.section}`}>
        <dl className={shop.details}>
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
    </section>
  );
}
