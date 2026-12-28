// 10.2 주문 상세 + 상태 변경
import admin from "@/components/admin/Admin.module.css";
import PageHead from "@/components/admin/PageHead";
import StatusPill from "@/components/admin/StatusPill";
import { OrderSkeleton } from "@/components/admin/AdminSkeleton";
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
      <PageHead title="주문 상세" back={{ href: "/admin/orders", label: "주문 목록" }} />
      <Suspense fallback={<OrderSkeleton />}>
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
      <section className={`${admin.panel} ${admin.pad} ${admin.section}`}>
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h2>{order.order_number}</h2>
            <StatusPill status={order.status}>{ORDER_STATUS_LABEL[order.status]}</StatusPill>
          </div>
          <p className={admin.muted}>주문일 {order.ordered_on}</p>
        </div>
        <OrderStatusForm id={order.id} status={order.status} labels={ORDER_STATUS_LABEL} />
      </section>

      <section className={admin.panel}>
        <h2 className={admin.blockhead}>주문 상품</h2>
        <div className={admin.table}>
          <table className="min-w-[560px]">
            <thead>
              <tr>
                <th scope="col">상품</th>
                <th scope="col" className={admin.num}>단가</th>
                <th scope="col" className={admin.num}>수량</th>
                <th scope="col" className={admin.num}>금액</th>
              </tr>
            </thead>
            <tbody>
              {order.items.map((item) => (
                <tr key={item.id}>
                  <td className={admin.text}>{item.perfume_name}</td>
                  <td className={admin.num}>
                    {won(item.unit_price)}
                  </td>
                  <td className={admin.num}>{item.quantity}</td>
                  <td className={admin.num}>
                    {won(item.unit_price * item.quantity)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className={admin.two}>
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
                className={admin.link}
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
    </>
  );
}

function InfoBox({ title, rows }: { title: string; rows: [string, React.ReactNode][] }) {
  return (
    <section className={`${admin.panel} ${admin.pad}`}>
      <h2>{title}</h2>
      <dl className={admin.info}>
        {rows.map(([label, value]) => (
          <div key={label} className="contents">
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
