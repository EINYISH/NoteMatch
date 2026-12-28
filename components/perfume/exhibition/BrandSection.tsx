// 기획전의 브랜드 한 곳: 왼쪽에 브랜드 소개, 오른쪽에 향수 소개
import Link from "next/link";
import { PerfumeTile } from "@/components/perfume/catalog/CatalogGrid";
import type { ExhibitionBrand } from "@/lib/exhibition";
import { isDupe } from "@/lib/similarity";
import type { ExhibitionPerfume } from "@/lib/types";
import styles from "./Exhibition.module.css";
import MorePerfumes from "./MorePerfumes";

const won = (price: number) => price.toLocaleString("ko-KR");

export default function BrandSection({ brand }: { brand: ExhibitionBrand }) {
  const { id, name, text, families, minPrice, maxPrice, featured, rest } = brand;
  const count = featured.length + rest.length;
  const titleId = `brand-${id}-title`;

  return (
    <section id={`brand-${id}`} aria-labelledby={titleId} className={styles.brand}>
      <div className={styles.about}>
        <h2 id={titleId}>
          {name}
          <span>{count}</span>
        </h2>
        {text && <p>{text}</p>}
        <dl className={styles.facts}>
          {families.length > 0 && (
            <div>
              <dt>향조</dt>
              <dd>{families.join(", ")}</dd>
            </div>
          )}
          <div>
            <dt>가격</dt>
            <dd>{minPrice === maxPrice ? won(minPrice) : `${won(minPrice)}~${won(maxPrice)}`}원</dd>
          </div>
        </dl>
        <a href="#brands" className={styles.back}>브랜드 다시 고르기</a>
      </div>

      <div className={styles.perfumes}>
        <PerfumeList perfumes={featured} />
        {rest.length > 0 && (
          <MorePerfumes label={`${name} 향수 ${count}개 모두 보기`}>
            <PerfumeList perfumes={rest} />
          </MorePerfumes>
        )}
      </div>
    </section>
  );
}

function PerfumeList({ perfumes }: { perfumes: ExhibitionPerfume[] }) {
  return (
    <ul className={styles.list}>
      {perfumes.map((perfume) => (
        <Item key={perfume.id} perfume={perfume} />
      ))}
    </ul>
  );
}

function Item({ perfume }: { perfume: ExhibitionPerfume }) {
  const { id, name, suits, price, volume_ml } = perfume;
  const href = `/products/${id}`;
  // 비어 있는 안내는 상품 상세처럼 줄을 숨긴다
  const facts = [
    ["분위기", perfume.moods.join(" · ")],
    ["장소", perfume.occasions.join(" · ")],
    ["계절", perfume.seasons.join(" · ")],
    ["지속력", perfume.longevity],
  ].filter(([, value]) => value);

  return (
    <li className={styles.item}>
      {/* 이름과 같은 곳으로 가는 링크라 키보드와 화면 낭독기에서는 건너뛴다 */}
      <Link href={href} tabIndex={-1} aria-hidden="true" className={styles.photo}>
        <PerfumeTile perfume={perfume} dupeBadge={isDupe(perfume)} />
      </Link>
      <div>
        <h3>
          <Link href={href}>{name}</Link>
        </h3>
        {suits && <p className={styles.suits}>{suits}</p>}
        <dl className={styles.facts}>
          {facts.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        <p className={styles.price}>
          {won(price)}원<small>{volume_ml}ml</small>
        </p>
      </div>
    </li>
  );
}
