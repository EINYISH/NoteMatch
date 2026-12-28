// 11.1 회원 목록: 검색 · 쪽 번호
import admin from "@/components/admin/Admin.module.css";
import PageHead from "@/components/admin/PageHead";
import StatusPill from "@/components/admin/StatusPill";
import { ListSkeleton } from "@/components/admin/AdminSkeleton";
import Button from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";
import Pagination from "@/components/ui/Pagination";
import { getAdminMembers } from "@/lib/admin";
import { requireAdmin } from "@/lib/auth";
import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { Suspense } from "react";

export const metadata: Metadata = { title: "회원 관리" };

const PATH = "/admin/members";

type SP = Record<string, string | string[] | undefined>;
const first = (v: SP[string]) => (Array.isArray(v) ? v[0] : v) ?? "";

export default function Page({ searchParams }: { searchParams: Promise<SP> }) {
  return (
    <>
      <PageHead title="회원 관리" />
      <Suspense fallback={<ListSkeleton label="회원을 불러오는 중입니다." columns={8} search />}>
        <MemberTable searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function MemberTable({ searchParams }: { searchParams: Promise<SP> }) {
  // 회원 개인정보를 읽으므로 반드시 조회보다 먼저 확인한다
  await requireAdmin();

  const sp = await searchParams;
  const q = first(sp.q).trim();
  const { members, total, page, totalPages } = await getAdminMembers({
    q,
    page: Math.max(1, Math.floor(Number(first(sp.page))) || 1),
  });

  return (
    <div className={admin.panel}>
      <div className={admin.toolbar}>
        <Form action={PATH} role="search" className={admin.search}>
          <input
            // 주소의 검색어가 바뀌면 칸을 새 값으로 다시 만든다
            key={q}
            type="search"
            name="q"
            defaultValue={q}
            placeholder="이름 · 이메일 검색"
            aria-label="회원 검색어"
            className="h-11 w-full rounded border bg-white px-3"
          />
          <Button type="submit">검색</Button>
        </Form>

        <p className={admin.muted}>
          {q ? `‘${q}’ 검색 결과` : "전체"} {total}명
        </p>
      </div>

      {members.length === 0 ? (
        <div className={admin.empty}>
          <EmptyState
            title="조건에 맞는 회원이 없습니다"
            action={{ href: PATH, label: "전체 회원 보기" }}
          />
        </div>
      ) : (
        <div className={admin.table}>
          <table className="min-w-[820px]">
            <thead>
              <tr>
                <th scope="col">이름</th>
                <th scope="col">이메일</th>
                <th scope="col">연락처</th>
                <th scope="col">가입일</th>
                <th scope="col">권한</th>
                <th scope="col" className={admin.num}>주문</th>
                <th scope="col">상태</th>
                <th scope="col">관리</th>
              </tr>
            </thead>
            <tbody>
              {members.map((member) => (
                <tr key={member.id}>
                  <td className={admin.text}>{member.name}</td>
                  <td className={admin.text}>{member.email}</td>
                  <td>{member.phone || "미등록"}</td>
                  <td>{member.joined_on}</td>
                  <td>
                    {member.role === "admin" ? <StatusPill status="SHIPPING">관리자</StatusPill> : "일반"}
                  </td>
                  <td className={admin.num}>
                    {member.order_count}건
                  </td>
                  <td>
                    <StatusPill status={member.withdrawn ? undefined : "PAID"}>
                      {member.withdrawn ? "탈퇴" : "활동"}
                    </StatusPill>
                  </td>
                  <td>
                    <Link
                      href={`${PATH}/${member.id}`}
                      aria-label={`${member.name} 상세`}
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
          searchParams={{ q: q || undefined }}
        />
      </div>
    </div>
  );
}
