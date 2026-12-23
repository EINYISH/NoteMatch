// 2.3 검색 결과: /search?q=키워드
import NoteFilter from "@/components/perfume/NoteFilter";
import PerfumeGrid from "@/components/perfume/PerfumeGrid";
import EmptyState from "@/components/ui/EmptyState";
import Pagination from "@/components/ui/Pagination";
import { getNoteOptions, getPerfumeList, PAGE_SIZE } from "@/lib/perfumes";
import { Suspense } from "react";

type SP = Record<string, string | string[] | undefined>;
const arr = (v: SP[string]) =>
  v === undefined ? [] : Array.isArray(v) ? v : [v];

export default function Page({ searchParams }: { searchParams: Promise<SP> }) {
  return (
    <div className="mx-auto max-w-[1200px] px-10 py-10">
      <Suspense fallback={<p className="text-gray-600">불러오는 중...</p>}>
        <SearchResult searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function SearchResult({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const q = (arr(sp.q)[0] ?? "").trim();
  const sort =
    (["latest", "price_asc", "price_desc", "popular"] as const).find(
      (s) => s === sp.sort,
    ) ?? "latest";
  const filter = {
    q,
    top: arr(sp.top).sort(),
    middle: arr(sp.middle).sort(),
    base: arr(sp.base).sort(),
    sort,
    page: Math.max(1, Math.floor(Number(sp.page)) || 1),
  };
  const [{ perfumes, total }, notes] = await Promise.all([
    getPerfumeList(filter),
    getNoteOptions(),
  ]);

  const filtered =
    filter.top.length + filter.middle.length + filter.base.length > 0;
  const empty = (
    <EmptyState
      title="찾는 향수가 없어요"
      description="다른 검색어로 찾아보거나 전체 목록에서 골라 보세요."
      action={{ href: "/products", label: "향수 목록 보기" }}
    />
  );

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-baseline gap-3">
        <h1 className="text-2xl font-bold">
          {q ? `‘${q}’ 검색 결과` : "전체 향수"}
        </h1>
        <p className="text-sm text-gray-600">{total}개</p>
      </div>

      {/* 검색어만으로 0건이면 필터 없이 안내만. 필터 때문이면 필터를 남겨 풀 수 있게 한다 */}
      {total === 0 && !filtered ? (
        empty
      ) : (
        <div className="flex flex-col gap-8 md:flex-row">
          {/* key: 주소가 바뀌면 이전 체크 상태를 버린다 */}
          <NoteFilter
            key={JSON.stringify(filter)}
            notes={notes}
            selected={filter}
            keyword={q}
          />
          <div className="flex flex-1 flex-col gap-6">
            {total === 0 ? empty : <PerfumeGrid perfumes={perfumes} />}
            <Pagination
              currentPage={filter.page}
              totalPages={Math.ceil(total / PAGE_SIZE)}
              basePath="/search"
              searchParams={sp}
            />
          </div>
        </div>
      )}
    </div>
  );
}
