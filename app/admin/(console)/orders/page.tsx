// 10.1 주문 목록: 상태 필터 · 쪽 번호
import admin from "@/components/admin/Admin.module.css";
import PageHead from "@/components/admin/PageHead";
import StatusPill from "@/components/admin/StatusPill";
import { ListSkeleton } from "@/components/admin/AdminSkeleton";
import { LinkButton } from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";
import Pagination from "@/components/ui/Pagination";
import { getAdminOrders, ORDER_STATUS_LABEL, type AdminOrderFilter } from "@/lib/admin";
import { requireAdmin } from "@/lib/auth";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

export const metadata: Metadata = { title: "주문 관리" };

const PATH = "/admin/orders";
const FILTERS: { value: AdminOrderFilter; label: string }[] = [
  { value: "ALL", label: "전체" },
  { value: "PAID", label: ORDER_STATUS_LABEL.PAID },
  { value: "SHIPPING", label: ORDER_STATUS_LABEL.SHIPPING },
  { value: "DELIVERED", label: ORDER_STATUS_LABEL.DELIVERED },
  { value: "CANCELLED", label: ORDER_STATUS_LABEL.CANCELLED },
];

type SP = Record<string, string | string[] | undefined>;
const first = (v: SP[string]) => (Array.isArray(v) ? v[0] : v) ?? "";

export default function Page({ searchParams }: { searchParams: Promise<SP> }) {
  return (
    <>
      <PageHead title="주문 관리" />
      <Suspense fallback={<ListSkeleton label="주문을 불러오는 중입니다." columns={6} filters={5} />}>
        <OrderTable searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function OrderTable({ searchParams }: { searchParams: Promise<SP> }) {
  // 회원의 주문 정보를 읽으므로 반드시 조회보다 먼저 확인한다
  await requireAdmin();

  const sp = await searchParams;
  const status = FILTERS.find((f) => f.value === first(sp.status))?.value ?? "ALL";
  const { orders, counts, page, totalPages } = await getAdminOrders({
    status,
    page: Math.max(1, Math.floor(Number(first(sp.page))) || 1),
  });

  return (
    <div className={admin.panel}>
      <div className={admin.toolbar}>
        <nav aria-label="주문 상태" className={admin.filters}>
          {FILTERS.map(({ value, label }) => (
            <LinkButton
              key={value}
              href={value === "ALL" ? PATH : `${PATH}?status=${value}`}
              variant={value === status ? "primary" : "secondary"}
              aria-current={value === status ? "page" : undefined}
            >
              {label} {counts[value]}
            </LinkButton>
          ))}
        </nav>
      </div>

      {orders.length === 0 ? (
        <div className={admin.empty}>
          <EmptyState
            title="해당하는 주문이 없습니다"
            action={status === "ALL" ? undefined : { href: PATH, label: "전체 주문 보기" }}
          />
        </div>
      ) : (
        <div className={admin.table}>
          <table className="min-w-[720px]">
            <thead>
              <tr>
                <th scope="col">주문번호</th>
                <th scope="col">주문일</th>
                <th scope="col">회원</th>
                <th scope="col" className={admin.num}>금액</th>
                <th scope="col">상태</th>
                <th scope="col">관리</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.id}>
                  <td>{order.order_number}</td>
                  <td>{order.ordered_on}</td>
                  <td className={admin.text}>{order.member_name}</td>
                  <td className={admin.num}>
                    ₩{order.total_price.toLocaleString("ko-KR")}
                  </td>
                  <td><StatusPill status={order.status}>{ORDER_STATUS_LABEL[order.status]}</StatusPill></td>
                  <td>
                    <Link
                      href={`${PATH}/${order.id}`}
                      aria-label={`${order.order_number} 상세`}
                      className={admin.action}
                    >
                      상세
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className={admin.pages}>
        <Pagination
          currentPage={page}
          totalPages={totalPages}
          basePath={PATH}
          searchParams={{ status: status === "ALL" ? undefined : status }}
        />
      </div>
    </div>
  );
}
