// 11.2 회원 상세 + 주문 내역
import admin from "@/components/admin/Admin.module.css";
import PageHead from "@/components/admin/PageHead";
import StatusPill from "@/components/admin/StatusPill";
import { MemberSkeleton } from "@/components/admin/AdminSkeleton";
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
      <PageHead title="회원 상세" back={{ href: "/admin/members", label: "회원 목록" }} />
      <Suspense fallback={<MemberSkeleton />}>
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
      <section className={`${admin.panel} ${admin.pad}`}>
        <h2>회원 정보</h2>
        <dl className={admin.info}>
          {info.map(([label, value]) => (
            <div key={label} className="contents">
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className={admin.panel}>
        <h2 className={admin.blockhead}>주문 내역 {member.orders.length}건</h2>
        {member.orders.length === 0 ? (
          <p className={`${admin.pad} ${admin.muted} text-center`}>주문 내역이 없습니다.</p>
        ) : (
          <div className={admin.table}>
            <table className="min-w-[620px]">
              <thead>
                <tr>
                  <th scope="col">주문번호</th>
                  <th scope="col">주문일</th>
                  <th scope="col" className={admin.num}>금액</th>
                  <th scope="col">상태</th>
                  <th scope="col">관리</th>
                </tr>
              </thead>
              <tbody>
                {member.orders.map((order) => (
                  <tr key={order.id}>
                    <td>{order.order_number}</td>
                    <td>{order.ordered_on}</td>
                    <td className={admin.num}>
                      ₩{order.total_price.toLocaleString("ko-KR")}
                    </td>
                    <td><StatusPill status={order.status}>{ORDER_STATUS_LABEL[order.status]}</StatusPill></td>
                    <td>
                      <Link
                        href={`/admin/orders/${order.id}`}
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
      </section>
    </>
  );
}
