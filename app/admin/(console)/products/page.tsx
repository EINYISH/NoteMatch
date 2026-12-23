// 9.1 상품 목록: 검색 · 상태 필터 · 쪽 번호 · 숨김
import HidePerfumeButton from "@/components/admin/HidePerfumeButton";
import PerfumeImage from "@/components/perfume/PerfumeImage";
import Button, { LinkButton } from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";
import Pagination from "@/components/ui/Pagination";
import {
  getAdminPerfumes,
  type AdminPerfume,
  type AdminPerfumeFilter,
} from "@/lib/admin";
import { requireAdmin } from "@/lib/auth";
import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { Suspense } from "react";

export const metadata: Metadata = { title: "상품 관리" };

const PATH = "/admin/products";
const FILTERS: { value: AdminPerfumeFilter; label: string }[] = [
  { value: "all", label: "전체" },
  { value: "no_stock", label: "재고 없음" },
  { value: "sold_out", label: "품절" },
  { value: "hidden", label: "숨김" },
];

type SP = Record<string, string | string[] | undefined>;
const first = (v: SP[string]) => (Array.isArray(v) ? v[0] : v) ?? "";

function statusLabel({ status, stock }: AdminPerfume) {
  if (status === "HIDDEN") return "숨김";
  if (status === "SOLD_OUT") return "품절";
  return stock === 0 ? "판매중 (재고 없음)" : "판매중";
}

export default function Page({ searchParams }: { searchParams: Promise<SP> }) {
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">상품 관리</h1>
        <LinkButton href={`${PATH}/new`} variant="primary">
          상품 등록
        </LinkButton>
      </div>
      <Suspense fallback={<p role="status">상품을 불러오는 중입니다.</p>}>
        <ProductTable searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function ProductTable({ searchParams }: { searchParams: Promise<SP> }) {
  await requireAdmin();

  const sp = await searchParams;
  const q = first(sp.q).trim();
  const filter = FILTERS.find((f) => f.value === first(sp.filter))?.value ?? "all";
  const { perfumes, counts, page, totalPages } = await getAdminPerfumes({
    q,
    filter,
    page: Math.max(1, Math.floor(Number(first(sp.page))) || 1),
  });

  // 기본값(검색어 없음, 전체)은 주소에 넣지 않는다
  const query = (target: AdminPerfumeFilter) => ({
    ...(q && { q }),
    ...(target !== "all" && { filter: target }),
  });

  return (
    <>
      <Form action={PATH} role="search" className="flex max-w-[480px] gap-2">
        {filter !== "all" && <input type="hidden" name="filter" value={filter} />}
        <input
          // 주소의 검색어가 바뀌면 칸을 새 값으로 다시 만든다
          key={q}
          type="search"
          name="q"
          defaultValue={q}
          placeholder="상품명 · 브랜드 검색"
          aria-label="상품 검색어"
          className="h-11 w-full rounded border border-gray-400 bg-white px-3 text-[15px] text-gray-800"
        />
        <Button type="submit">검색</Button>
      </Form>

      <nav aria-label="상품 상태" className="flex flex-wrap gap-2">
        {FILTERS.map(({ value, label }) => (
          <LinkButton
            key={value}
            href={`${PATH}?${new URLSearchParams(query(value))}`}
            variant={value === filter ? "primary" : "secondary"}
            aria-current={value === filter ? "page" : undefined}
          >
            {label} {counts[value]}
          </LinkButton>
        ))}
      </nav>

      {perfumes.length === 0 ? (
        <EmptyState
          title="조건에 맞는 상품이 없습니다"
          action={{ href: PATH, label: "전체 상품 보기" }}
        />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] border-collapse text-left text-[15px]">
            <thead className="border-b border-gray-400 bg-gray-100">
              <tr>
                <th scope="col" className="px-3 py-3">이미지</th>
                <th scope="col" className="px-3 py-3">상품명</th>
                <th scope="col" className="px-3 py-3">브랜드</th>
                <th scope="col" className="px-3 py-3 text-right">가격</th>
                <th scope="col" className="px-3 py-3 text-right">재고</th>
                <th scope="col" className="px-3 py-3">판매 상태</th>
                <th scope="col" className="px-3 py-3">관리</th>
              </tr>
            </thead>
            <tbody>
              {perfumes.map((perfume) => (
                <tr key={perfume.id} className="border-b border-gray-300">
                  <td className="px-3 py-2">
                    <PerfumeImage
                      src={perfume.image_url}
                      alt=""
                      sizes="48px"
                      className="size-12"
                    />
                  </td>
                  <td className="px-3 py-2">{perfume.name}</td>
                  <td className="whitespace-nowrap px-3 py-2">{perfume.brand_name}</td>
                  <td className="whitespace-nowrap px-3 py-2 text-right tabular-nums">
                    ₩{perfume.price.toLocaleString("ko-KR")}
                  </td>
                  <td className="px-3 py-2 text-right tabular-nums">{perfume.stock}</td>
                  <td className="whitespace-nowrap px-3 py-2">{statusLabel(perfume)}</td>
                  <td className="whitespace-nowrap px-1 py-2">
                    <Link
                      href={`${PATH}/${perfume.id}/edit`}
                      aria-label={`${perfume.name} 수정`}
                      className="inline-flex min-h-11 items-center px-2 underline underline-offset-4"
                    >
                      수정
                    </Link>
                    {perfume.status !== "HIDDEN" && (
                      <HidePerfumeButton id={perfume.id} name={perfume.name} />
                    )}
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
        searchParams={query(filter)}
      />
    </>
  );
}
