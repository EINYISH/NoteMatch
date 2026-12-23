// 11.1 회원 목록: 검색 · 쪽 번호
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
      <h1 className="text-2xl font-bold">회원 관리</h1>
      <Suspense fallback={<p role="status">회원을 불러오는 중입니다.</p>}>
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
    <>
      <Form action={PATH} role="search" className="flex max-w-[480px] gap-2">
        <input
          // 주소의 검색어가 바뀌면 칸을 새 값으로 다시 만든다
          key={q}
          type="search"
          name="q"
          defaultValue={q}
          placeholder="이름 · 이메일 검색"
          aria-label="회원 검색어"
          className="h-11 w-full rounded border border-gray-400 bg-white px-3 text-[15px] text-gray-800"
        />
        <Button type="submit">검색</Button>
      </Form>

      <p className="text-sm text-gray-600">
        {q ? `‘${q}’ 검색 결과` : "전체"} {total}명
      </p>

      {members.length === 0 ? (
        <EmptyState
          title="조건에 맞는 회원이 없습니다"
          action={{ href: PATH, label: "전체 회원 보기" }}
        />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] border-collapse text-left text-[15px]">
            <thead className="border-b border-gray-400 bg-gray-100">
              <tr>
                <th scope="col" className="px-3 py-3">이름</th>
                <th scope="col" className="px-3 py-3">이메일</th>
                <th scope="col" className="px-3 py-3">연락처</th>
                <th scope="col" className="px-3 py-3">가입일</th>
                <th scope="col" className="px-3 py-3">권한</th>
                <th scope="col" className="px-3 py-3 text-right">주문</th>
                <th scope="col" className="px-3 py-3">상태</th>
                <th scope="col" className="px-3 py-3">관리</th>
              </tr>
            </thead>
            <tbody>
              {members.map((member) => (
                <tr key={member.id} className="border-b border-gray-300">
                  <td className="px-3 py-2">{member.name}</td>
                  <td className="px-3 py-2 break-all">{member.email}</td>
                  <td className="whitespace-nowrap px-3 py-2">{member.phone || "미등록"}</td>
                  <td className="whitespace-nowrap px-3 py-2 tabular-nums">{member.joined_on}</td>
                  <td className="whitespace-nowrap px-3 py-2">
                    {member.role === "admin" ? "관리자" : "일반"}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2 text-right tabular-nums">
                    {member.order_count}건
                  </td>
                  <td className="whitespace-nowrap px-3 py-2">
                    {member.withdrawn ? "탈퇴" : "활동"}
                  </td>
                  <td className="whitespace-nowrap px-1 py-2">
                    <Link
                      href={`${PATH}/${member.id}`}
                      aria-label={`${member.name} 상세`}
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
        searchParams={{ q: q || undefined }}
      />
    </>
  );
}
