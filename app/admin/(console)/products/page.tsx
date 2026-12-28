// 9.1 상품 목록: 검색 · 상태 필터 · 쪽 번호 · 숨김 · 삭제
import admin from "@/components/admin/Admin.module.css";
import AdminIcon from "@/components/admin/AdminIcon";
import PageHead from "@/components/admin/PageHead";
import StatusPill from "@/components/admin/StatusPill";
import { ListSkeleton } from "@/components/admin/AdminSkeleton";
import DeletePerfumeButton from "@/components/admin/DeletePerfumeButton";
import HidePerfumeButton from "@/components/admin/HidePerfumeButton";
import { blotterPhoto } from "@/components/perfume/blotter/photo";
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
      <PageHead title="상품 관리">
        <LinkButton href={`${PATH}/new`} variant="primary">
          <AdminIcon name="plus" size={17} />
          상품 등록
        </LinkButton>
      </PageHead>
      <Suspense fallback={<ListSkeleton label="상품을 불러오는 중입니다." columns={5} search filters={4} />}>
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
    <div className={admin.panel}>
      <div className={admin.toolbar}>
        <Form action={PATH} role="search" className={admin.search}>
          {filter !== "all" && <input type="hidden" name="filter" value={filter} />}
          <input
            // 주소의 검색어가 바뀌면 칸을 새 값으로 다시 만든다
            key={q}
            type="search"
            name="q"
            defaultValue={q}
            placeholder="상품명 · 브랜드 검색"
            aria-label="상품 검색어"
            className="h-11 w-full rounded border bg-white px-3"
          />
          <Button type="submit">검색</Button>
        </Form>

        <nav aria-label="상품 상태" className={admin.filters}>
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
      </div>

      {perfumes.length === 0 ? (
        <div className={admin.empty}>
          <EmptyState
            title="조건에 맞는 상품이 없습니다"
            action={{ href: PATH, label: "전체 상품 보기" }}
          />
        </div>
      ) : (
        <div className={admin.table}>
          <table className="min-w-[820px]">
            <thead>
              <tr>
                <th scope="col">상품명</th>
                <th scope="col" className={admin.num}>가격</th>
                <th scope="col" className={admin.num}>재고</th>
                <th scope="col">판매 상태</th>
                <th scope="col">관리</th>
              </tr>
            </thead>
            <tbody>
              {perfumes.map((perfume) => (
                <tr key={perfume.id}>
                  <td className={admin.text}>
                    <div className={admin.product}>
                      <PerfumeImage
                        // 쇼핑몰 카드와 같은 누끼 사진. 누끼가 없는 상품만 원본을 보여 준다
                        src={blotterPhoto(perfume) ?? perfume.image_url}
                        alt=""
                        sizes="48px"
                        className="size-12 shrink-0"
                      />
                      <span>
                        {perfume.name}
                        <small>{perfume.brand_name}</small>
                      </span>
                    </div>
                  </td>
                  <td className={admin.num}>
                    ₩{perfume.price.toLocaleString("ko-KR")}
                  </td>
                  <td className={admin.num}>{perfume.stock}</td>
                  <td>
                    <StatusPill
                      status={perfume.status === "ON_SALE" && perfume.stock === 0 ? "SOLD_OUT" : perfume.status}
                    >
                      {statusLabel(perfume)}
                    </StatusPill>
                  </td>
                  <td>
                    <div className={admin.actions}>
                      <Link
                        href={`${PATH}/${perfume.id}/edit`}
                        aria-label={`${perfume.name} 수정`}
                        className={admin.action}
                      >
                        수정
                      </Link>
                      {perfume.status !== "HIDDEN" && (
                        <HidePerfumeButton id={perfume.id} name={perfume.name} />
                      )}
                      <DeletePerfumeButton id={perfume.id} name={perfume.name} />
                    </div>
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
          searchParams={query(filter)}
        />
      </div>
    </div>
  );
}
