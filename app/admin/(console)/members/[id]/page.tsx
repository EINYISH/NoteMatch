// 11.2 회원 상세 + 주문 내역
import { getAdminMember, ORDER_STATUS_LABEL } from "@/lib/admin";
import { requireAdmin } from "@/lib/auth";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

export const metadata: Metadata = { title: "회원 상세" };

type Props = { params: Promise<{ id: string }> };

export default function Page({ params }: Props) {
  return (
    <>
      <Link
        href="/admin/members"
        className="inline-flex min-h-11 items-center self-start underline underline-offset-4"
      >
        [뒤로] 회원 목록
      </Link>
      <h1 className="text-2xl font-bold">회원 상세</h1>
      <Suspense fallback={<p role="status">회원 정보를 불러오는 중입니다.</p>}>
        <MemberDetail params={params} />
      </Suspense>
    </>
  );
}

async function MemberDetail({ params }: Props) {
  // 회원 개인정보를 읽으므로 반드시 조회보다 먼저 확인한다
  await requireAdmin();

  const member = await getAdminMember((await params).id);
  if (!member) notFound();

  const info = [
    ["이메일", member.email],
    ["이름", member.name],
    ["연락처", member.phone || "미등록"],
    ["주소", member.address || "미등록"],
    ["권한", member.role === "admin" ? "관리자" : "일반"],
    ["가입일", member.joined_on],
    ["상태", member.withdrawn ? "탈퇴" : "활동"],
  ];

  return (
    <>
      <dl className="grid max-w-[640px] grid-cols-[80px_1fr] gap-x-6 gap-y-3 rounded border border-gray-300 p-6 text-[15px]">
        {info.map(([label, value]) => (
          <div key={label} className="contents">
            <dt className="text-gray-600">{label}</dt>
            <dd className="min-w-0 break-words">{value}</dd>
          </div>
        ))}
      </dl>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-bold">이 회원의 주문 내역 {member.orders.length}건</h2>
        {member.orders.length === 0 ? (
          <p className="text-gray-600">주문 내역이 없습니다.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] border-collapse text-left text-[15px]">
              <thead className="border-b border-gray-400 bg-gray-100">
                <tr>
                  <th scope="col" className="px-3 py-3">주문번호</th>
                  <th scope="col" className="px-3 py-3">주문일</th>
                  <th scope="col" className="px-3 py-3 text-right">금액</th>
                  <th scope="col" className="px-3 py-3">상태</th>
                  <th scope="col" className="px-3 py-3">관리</th>
                </tr>
              </thead>
              <tbody>
                {member.orders.map((order) => (
                  <tr key={order.id} className="border-b border-gray-300">
                    <td className="whitespace-nowrap px-3 py-2">{order.order_number}</td>
                    <td className="whitespace-nowrap px-3 py-2 tabular-nums">{order.ordered_on}</td>
                    <td className="whitespace-nowrap px-3 py-2 text-right tabular-nums">
                      ₩{order.total_price.toLocaleString("ko-KR")}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2">{ORDER_STATUS_LABEL[order.status]}</td>
                    <td className="whitespace-nowrap px-1 py-2">
                      <Link
                        href={`/admin/orders/${order.id}`}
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
      </section>
    </>
  );
}
