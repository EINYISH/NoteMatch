// 10.1 주문 목록: 상태 필터 · 쪽 번호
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
      <h1 className="text-2xl font-bold">주문 관리</h1>
      <Suspense fallback={<p role="status">주문을 불러오는 중입니다.</p>}>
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
    <>
      <nav aria-label="주문 상태" className="flex flex-wrap gap-2">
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

      {orders.length === 0 ? (
        <EmptyState
          title="해당하는 주문이 없습니다"
          action={status === "ALL" ? undefined : { href: PATH, label: "전체 주문 보기" }}
        />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] border-collapse text-left text-[15px]">
            <thead className="border-b border-gray-400 bg-gray-100">
              <tr>
                <th scope="col" className="px-3 py-3">주문번호</th>
                <th scope="col" className="px-3 py-3">주문일</th>
                <th scope="col" className="px-3 py-3">회원</th>
                <th scope="col" className="px-3 py-3 text-right">금액</th>
                <th scope="col" className="px-3 py-3">상태</th>
                <th scope="col" className="px-3 py-3">관리</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.id} className="border-b border-gray-300">
                  <td className="whitespace-nowrap px-3 py-2">{order.order_number}</td>
                  <td className="whitespace-nowrap px-3 py-2 tabular-nums">{order.ordered_on}</td>
                  <td className="px-3 py-2">{order.member_name}</td>
                  <td className="whitespace-nowrap px-3 py-2 text-right tabular-nums">
                    ₩{order.total_price.toLocaleString("ko-KR")}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2">{ORDER_STATUS_LABEL[order.status]}</td>
                  <td className="whitespace-nowrap px-1 py-2">
                    <Link
                      href={`${PATH}/${order.id}`}
                      aria-label={`${order.order_number} 상세`}
                      className="inline-flex min-h-11 items-center px-2 underline underline-offset-4"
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

      <Pagination
        currentPage={page}
        totalPages={totalPages}
        basePath={PATH}
        searchParams={{ status: status === "ALL" ? undefined : status }}
      />
    </>
  );
}
