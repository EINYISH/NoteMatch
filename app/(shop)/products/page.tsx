// 2.2 목록 + 노트 필터

import NoteFilter from "@/components/perfume/NoteFilter";
import PerfumeGrid from "@/components/perfume/PerfumeGrid";
import Pagination from "@/components/ui/Pagination";
import { getNoteOptions, getPerfumeList, PAGE_SIZE } from "@/lib/perfumes";
import { Suspense } from "react";

type SP = Record<string, string | string[] | undefined>;
const arr = (v: SP[string]) =>
  v === undefined ? [] : Array.isArray(v) ? v : [v];

export default function Page({ searchParams }: { searchParams: Promise<SP> }) {
  return (
    <div className="mx-auto max-w-[1200px] px-10 py-10">
      <h1 className="mb-6 text-2xl font-bold">향수 목록</h1>
      <Suspense fallback={<p className="text-gray-600">불러오는 중...</p>}>
        <ProductList searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function ProductList({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const sort =
    (["latest", "price_asc", "price_desc", "popular"] as const).find(
      (s) => s === sp.sort,
    ) ?? "latest";
  const filter = {
    top: arr(sp.top).sort(),
    middle: arr(sp.middle).sort(),
    base: arr(sp.base).sort(),
    sort,
    page: Math.max(1, Number(sp.page) || 1),
  };
  const [{ perfumes, total }, notes] = await Promise.all([
    getPerfumeList(filter),
    getNoteOptions(),
  ]);

  return (
    <div className="flex flex-col gap-8 md:flex-row">
      <NoteFilter notes={notes} selected={filter} />
      <div className="flex-1 flex flex-col gap-6">
        <p className="text-sm text-gray-600">총 {total}개</p>
        <PerfumeGrid perfumes={perfumes} />
        <Pagination
          currentPage={filter.page}
          totalPages={Math.ceil(total / PAGE_SIZE)}
          basePath="/products"
          searchParams={sp}
        />
      </div>
    </div>
  );
}
