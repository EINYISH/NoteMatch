// 향수 노트: 상품에 적힌 노트를 모아 보여 준다. 노트 표가 따로 없어 이름은 상품 수정에서 고친다.
import admin from "@/components/admin/Admin.module.css";
import PageHead from "@/components/admin/PageHead";
import { ListSkeleton } from "@/components/admin/AdminSkeleton";
import Button, { LinkButton } from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";
import Pagination from "@/components/ui/Pagination";
import { getNoteUsages, type NoteLayer } from "@/lib/admin-products";
import { requireAdmin } from "@/lib/auth";
import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { Suspense } from "react";

export const metadata: Metadata = { title: "향수 노트" };

const PATH = "/admin/notes";
const PAGE_SIZE = 20;
const LAYERS: { value: NoteLayer; label: string }[] = [
  { value: "top", label: "탑" },
  { value: "middle", label: "미들" },
  { value: "base", label: "베이스" },
];

type SP = Record<string, string | string[] | undefined>;
const first = (v: SP[string]) => (Array.isArray(v) ? v[0] : v) ?? "";

export default function Page({ searchParams }: { searchParams: Promise<SP> }) {
  return (
    <>
      <PageHead title="향수 노트">
        <p className={admin.muted}>
          상품에 적힌 노트를 모아 보여 줘요. 새 노트는 상품 등록에서 적으면 추가되고, 이름은 그
          노트를 쓰는 상품을 열어 고쳐요.
        </p>
      </PageHead>
      <Suspense fallback={<ListSkeleton label="노트를 불러오는 중입니다." columns={3} search filters={4} />}>
        <NoteTable searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function NoteTable({ searchParams }: { searchParams: Promise<SP> }) {
  await requireAdmin();

  const sp = await searchParams;
  const q = first(sp.q).trim();
  const layer = LAYERS.find(({ value }) => value === first(sp.layer))?.value;

  const found = (await getNoteUsages()).filter((note) =>
    note.name.toLowerCase().includes(q.toLowerCase()),
  );
  const inLayer = (value?: NoteLayer) =>
    value ? found.filter((note) => note.layers.includes(value)) : found;
  const notes = inLayer(layer);

  const totalPages = Math.max(1, Math.ceil(notes.length / PAGE_SIZE));
  const page = Math.min(Math.max(1, Math.floor(Number(first(sp.page))) || 1), totalPages);

  // 기본값(검색어 없음, 전체)은 주소에 넣지 않는다
  const query = (target?: NoteLayer) => ({
    ...(q && { q }),
    ...(target && { layer: target }),
  });

  return (
    <div className={admin.panel}>
      <div className={admin.toolbar}>
        <Form action={PATH} role="search" className={admin.search}>
          {layer && <input type="hidden" name="layer" value={layer} />}
          <input
            // 주소의 검색어가 바뀌면 칸을 새 값으로 다시 만든다
            key={q}
            type="search"
            name="q"
            defaultValue={q}
            placeholder="노트 이름 검색"
            aria-label="노트 검색어"
            className="h-11 w-full rounded border bg-white px-3"
          />
          <Button type="submit">검색</Button>
        </Form>

        <nav aria-label="노트 위치" className={admin.filters}>
          {[{ value: undefined, label: "전체" }, ...LAYERS].map(({ value, label }) => (
            <LinkButton
              key={label}
              href={`${PATH}?${new URLSearchParams(query(value))}`}
              variant={value === layer ? "primary" : "secondary"}
              aria-current={value === layer ? "page" : undefined}
            >
              {label} {inLayer(value).length}
            </LinkButton>
          ))}
        </nav>
      </div>

      {notes.length === 0 ? (
        <div className={admin.empty}>
          <EmptyState
            title="조건에 맞는 노트가 없습니다"
            action={{ href: PATH, label: "전체 노트 보기" }}
          />
        </div>
      ) : (
        <div className={admin.table}>
          <table className="min-w-[640px]">
            <thead>
              <tr>
                <th scope="col" className="w-1/4">노트</th>
                <th scope="col" className="w-1/4">쓰는 위치</th>
                <th scope="col">쓰는 상품</th>
              </tr>
            </thead>
            <tbody>
              {notes.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((note) => (
                <tr key={note.name}>
                  <td className={admin.text}>{note.name}</td>
                  <td>
                    {LAYERS.filter(({ value }) => note.layers.includes(value))
                      .map(({ label }) => label)
                      .join(" · ")}
                  </td>
                  <td className={admin.text}>
                    <details>
                      <summary>{note.perfumes.length}개</summary>
                      <ul className="mt-2 flex flex-col">
                        {note.perfumes.map((perfume) => (
                          <li key={perfume.id}>
                            <Link
                              href={`/admin/products/${perfume.id}/edit`}
                              prefetch={false}
                            >
                              {perfume.brand_name} {perfume.name}
                              {perfume.status === "HIDDEN" && " (숨김)"}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </details>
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
          searchParams={query(layer)}
        />
      </div>
    </div>
  );
}
