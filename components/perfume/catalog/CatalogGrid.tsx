// 메인, 전체 상품 목록, 검색 결과의 카드: 누끼 사진 · 브랜드 · 향수명 · 대표 노트 · 가격
import Image from "next/image";
import Link from "next/link";
import LikeButton from "@/components/like/LikeButton";
import { blotterPhoto } from "@/components/perfume/blotter/photo";
import PerfumeImage from "@/components/perfume/PerfumeImage";
import { isDupe } from "@/lib/similarity";
import type { PerfumeListItem } from "@/lib/types";
import styles from "./Catalog.module.css";

export default function CatalogGrid({ perfumes }: { perfumes: PerfumeListItem[] }) {
  return (
    <ul className={styles.grid}>
      {perfumes.map((perfume) => (
        <li key={perfume.id}>
          <Card perfume={perfume} />
        </li>
      ))}
    </ul>
  );
}

/** 카드 사진 칸. 듀프 화면도 함께 쓰는데, 거기서는 모두 듀프라 배지를 달지 않는다 */
export function PerfumeTile({ perfume, dupeBadge = false }: {
  perfume: PerfumeListItem;
  dupeBadge?: boolean;
}) {
  const { name, brand_name, image_url, status } = perfume;
  const alt = `${brand_name} ${name}`;
  const cutout = blotterPhoto(perfume);

  return (
    <span className={styles.tile}>
      {cutout ? (
        <span className={styles.object}>
          <Image src={cutout} alt={alt} fill sizes="(max-width: 740px) 45vw, 22vw" />
        </span>
      ) : (
        <PerfumeImage
          src={image_url}
          alt={alt}
          sizes="(max-width: 740px) 45vw, 22vw"
          className={styles.photo}
        />
      )}
      <span className={styles.badges}>
        {dupeBadge && <span className={styles.dupe}>듀프</span>}
        {status === "SOLD_OUT" && <span className={styles.soldOut}>품절</span>}
      </span>
    </span>
  );
}

export function Card({ perfume }: { perfume: PerfumeListItem }) {
  const { id, name, brand_name, price } = perfume;
  // 단계마다 대표 노트 하나씩
  const notes = new Set(
    [perfume.top_notes[0], perfume.middle_notes[0], perfume.base_notes[0]].filter(Boolean),
  );

  return (
    <div className={styles.card}>
      <Link href={`/products/${id}`} className={styles.product}>
        <PerfumeTile perfume={perfume} dupeBadge={isDupe(perfume)} />
        <span className={styles.brand}>{brand_name}</span>
        <span className={styles.name}>{name}</span>
        {notes.size > 0 && <span className={styles.notes}>{[...notes].join(" · ")}</span>}
        <span className={styles.price}>
          {price.toLocaleString("ko-KR")}
          <small>원</small>
        </span>
      </Link>
      <LikeButton perfumeId={id} name={`${brand_name} ${name}`} />
    </div>
  );
}
