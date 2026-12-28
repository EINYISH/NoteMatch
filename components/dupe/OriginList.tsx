// 듀프 찾기의 첫 화면 목록: 듀프가 있는 오리지널만 보여 주고 향조와 브랜드로 좁힌다. 처음에는 가장 비슷한 듀프가 있는 순
import Link from "next/link";
import { PerfumeTile } from "@/components/perfume/catalog/CatalogGrid";
import catalog from "@/components/perfume/catalog/Catalog.module.css";
import EmptyState from "@/components/ui/EmptyState";
import { findDupes } from "@/lib/similarity";
import type { DupeItem } from "@/lib/types";
import { SCENT_FAMILIES } from "@/lib/validators";
import styles from "./Dupe.module.css";
import OriginFilter, { type OriginSelection, type OriginSort } from "./OriginFilter";

type Origin = { perfume: DupeItem; dupes: ReturnType<typeof findDupes<DupeItem>> };

const ORDER: Record<OriginSort, (a: Origin, b: Origin) => number> = {
  score: (a, b) => b.dupes[0].score - a.dupes[0].score,
  price_asc: (a, b) => a.perfume.price - b.perfume.price,
  price_desc: (a, b) => b.perfume.price - a.perfume.price,
};

export default function OriginList({ all, filter }: { all: DupeItem[]; filter: OriginSelection }) {
  const origins = all
    .map((perfume) => ({ perfume, dupes: findDupes(perfume, all) }))
    .filter(({ dupes }) => dupes.length > 0);
  // 골라도 결과가 없는 향조와 브랜드는 보여 주지 않는다
  const families = SCENT_FAMILIES.filter((f) => origins.some(({ perfume }) => perfume.scent_families.includes(f)));
  const brands = [...new Set(origins.map(({ perfume }) => perfume.brand_name))].sort((a, b) => a.localeCompare(b, "ko"));
  // 주소에 적힌 브랜드가 목록에 없으면 모든 브랜드를 보여 준다
  const brand = brands.find((name) => name === filter.brand);
  const shown = origins
    .filter(({ perfume }) =>
      (filter.families.length === 0 || perfume.scent_families.some((f) => filter.families.includes(f))) &&
      (!brand || perfume.brand_name === brand),
    )
    .sort(ORDER[filter.sort]);

  return (
    <>
      <OriginFilter selected={{ ...filter, brand }} families={families} brands={brands} count={shown.length} />
      {shown.length > 0 ? (
        <Origins origins={shown} />
      ) : (
        <EmptyState title="조건에 맞는 향수가 없어요" action={{ href: "/dupes", label: "조건 모두 풀기" }} />
      )}
    </>
  );
}

function Origins({ origins }: { origins: Origin[] }) {
  return (
    <ul className={catalog.grid}>
      {origins.map(({ perfume, dupes }) => (
        <li key={perfume.id}>
          <Link href={`/products/${perfume.id}/dupes`} className={catalog.product}>
            <PerfumeTile perfume={perfume} />
            <span className={catalog.brand}>{perfume.brand_name}</span>
            <span className={catalog.name}>{perfume.name}</span>
            <span className={catalog.price}>
              {perfume.price.toLocaleString("ko-KR")}
              <small>원</small>
            </span>
            <span className={styles.unit}>
              {`듀프 ${dupes.length}개 · 유사도 최고 ${Math.round(dupes[0].score)}%`}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
