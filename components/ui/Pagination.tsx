// 페이지네이션: [이전] 1 2 3 [다음], 현재 검색 조건(쿼리)은 유지
import Link from "next/link";

type PaginationProps = {
  currentPage: number;
  totalPages: number;
  /** 링크 기본 경로 (예: "/products") */
  basePath: string;
  /** 유지할 쿼리 (카테고리, 정렬, 검색어 등) */
  searchParams?: Record<string, string | string[] | undefined>;
  /** 한 번에 보여 줄 페이지 번호 수 */
  maxVisible?: number;
};

const itemClass =
  "inline-flex min-h-11 min-w-11 items-center justify-center rounded border px-3 text-[15px]";

export default function Pagination({
  currentPage,
  totalPages,
  basePath,
  searchParams = {},
  maxVisible = 5,
}: PaginationProps) {
  if (totalPages <= 1) return null;

  const page = Math.min(Math.max(1, currentPage), totalPages);

  const hrefFor = (target: number) => {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(searchParams)) {
      if (key === "page" || value === undefined) continue;
      for (const v of Array.isArray(value) ? value : [value]) params.append(key, v);
    }
    if (target > 1) params.set("page", String(target));
    const query = params.toString();
    return query ? `${basePath}?${query}` : basePath;
  };

  // 현재 페이지가 가운데 오도록 번호 범위 계산
  const half = Math.floor(maxVisible / 2);
  let start = Math.max(1, page - half);
  const end = Math.min(totalPages, start + maxVisible - 1);
  start = Math.max(1, end - maxVisible + 1);
  const pages = Array.from({ length: end - start + 1 }, (_, i) => start + i);

  return (
    <nav aria-label="페이지" className="flex flex-wrap justify-center gap-2">
      {page > 1 ? (
        <Link href={hrefFor(page - 1)} className={`${itemClass} border-gray-400 hover:bg-gray-100`}>
          [이전]
        </Link>
      ) : (
        <span aria-disabled="true" className={`${itemClass} border-gray-200 text-gray-400`}>
          [이전]
        </span>
      )}

      {pages.map((p) => (
        <Link
          key={p}
          href={hrefFor(p)}
          aria-current={p === page ? "page" : undefined}
          className={`${itemClass} ${
            p === page
              ? "border-gray-700 bg-gray-700 font-bold text-white"
              : "border-gray-400 text-gray-800 hover:bg-gray-100"
          }`}
        >
          {p}
        </Link>
      ))}

      {page < totalPages ? (
        <Link href={hrefFor(page + 1)} className={`${itemClass} border-gray-400 hover:bg-gray-100`}>
          [다음]
        </Link>
      ) : (
        <span aria-disabled="true" className={`${itemClass} border-gray-200 text-gray-400`}>
          [다음]
        </span>
      )}
    </nav>
  );
}
