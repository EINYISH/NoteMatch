// 듀프 찾기의 첫 화면 목록: 듀프가 있는 오리지널만 가장 비슷한 듀프가 있는 순으로 보여 준다
import Link from "next/link";
import { PerfumeTile } from "@/components/perfume/catalog/CatalogGrid";
import catalog from "@/components/perfume/catalog/Catalog.module.css";
import { findDupes } from "@/lib/similarity";
import type { DupeItem } from "@/lib/types";
import styles from "./Dupe.module.css";

export default function OriginList({ all }: { all: DupeItem[] }) {
  const origins = all
    .map((perfume) => ({ perfume, dupes: findDupes(perfume, all) }))
    .filter(({ dupes }) => dupes.length > 0)
    .sort((a, b) => b.dupes[0].score - a.dupes[0].score);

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
