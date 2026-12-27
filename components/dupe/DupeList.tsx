// 듀프 목록: 유사도가 높은 순으로 카드를 보여 주고, 누르면 1:1 비교로 이동한다
import Link from "next/link";
import { PerfumeTile } from "@/components/perfume/catalog/CatalogGrid";
import catalog from "@/components/perfume/catalog/Catalog.module.css";
import { sharedNotes, unitPrice } from "@/lib/similarity";
import type { DupeItem } from "@/lib/types";
import styles from "./Dupe.module.css";

type DupeListProps = {
  origin: DupeItem;
  dupes: { perfume: DupeItem; score: number }[];
};

export default function DupeList({ origin, dupes }: DupeListProps) {
  return (
    <ul className={catalog.grid}>
      {dupes.map(({ perfume, score }) => {
        const saving = Math.round((1 - unitPrice(perfume) / unitPrice(origin)) * 100);
        return (
          <li key={perfume.id}>
            <Link href={`/products/${origin.id}/dupes/${perfume.id}`} className={catalog.product}>
              <PerfumeTile perfume={perfume} />
              <span className={styles.score}>유사도 {Math.round(score)}%</span>
              <span className={catalog.brand}>{perfume.brand_name}</span>
              <span className={catalog.name}>{perfume.name}</span>
              <span className={catalog.notes}>
                겹치는 노트 {sharedNotes(perfume, origin).join(" · ")}
              </span>
              <span className={catalog.price}>
                {perfume.price.toLocaleString("ko-KR")}
                <small>원</small>
              </span>
              <span className={styles.unit}>
                10ml당 {Math.round(unitPrice(perfume) * 10).toLocaleString("ko-KR")}원
                {saving > 0 && <b> {saving}% 저렴</b>}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
