// 2.1 메인 페이지: 향조별 상품과 노트 색상 탐색

import { blotterPhoto } from "@/components/perfume/blotter/photo";
import catalog from "@/components/perfume/catalog/Catalog.module.css";
import CatalogGrid, { Card } from "@/components/perfume/catalog/CatalogGrid";
import NotePicker from "@/components/perfume/home/NotePicker";
import EmptyState from "@/components/ui/EmptyState";
import { homeFamilies } from "@/lib/home-families";
import { getDupePool, getNewPerfumes, getRecommendedPerfumes } from "@/lib/perfumes";
import type { PerfumeListItem } from "@/lib/types";
import Link from "next/link";
import { Suspense } from "react";
import styles from "./home.module.css";

const page = `${catalog.catalog} ${styles.page}`;

async function Families() {
  const perfumes = await getDupePool();
  const families = homeFamilies(perfumes);
  if (perfumes.length === 0) {
    return (
      <div className={page}>
        <EmptyState
          title="아직 등록된 향수가 없습니다."
          description="곧 새로운 향수가 들어올 예정입니다."
          action={{ href: "/products", label: "향수 목록 보기" }}
        />
      </div>
    );
  }
  return (
    <NotePicker
      initial="플로럴"
      families={families.map(({ name, color, colors, notes, featured }) => {
        const cutout = featured ? blotterPhoto(featured) : null;
        const src = cutout ?? featured?.image_url;
        return {
          name, color, colors, notes,
          bottle: featured && src ? {
            src, alt: `${featured.brand_name} ${featured.name}`, id: featured.id,
            cutout: Boolean(cutout),
          } : null,
        };
      })}
      results={families.map(({ name, count, picks }) => (
        <section key={name} className={page}>
          <div className={styles.sectionHead}>
            <h2>{name} 추천 향수</h2>
            <Link href={`/products?family=${encodeURIComponent(name)}`}>모두 보기 →</Link>
          </div>
          {picks.length > 0 ? (
            <div className={styles.results}>
              {picks.map((perfume) => <Card key={perfume.id} perfume={perfume} />)}
              <Link href={`/products?family=${encodeURIComponent(name)}`} className={styles.all}>
                <strong>{count}</strong>
                <span>{name} 향수 모두 보기 →</span>
              </Link>
            </div>
          ) : (
            <EmptyState title="현재 판매 중인 향수가 없어요" action={{ href: `/products?family=${encodeURIComponent(name)}`, label: `${name} 전체 향수 보기` }} />
          )}
        </section>
      ))}
    />
  );
}

/** 추천 향수, 신상품 구역. 보여 줄 향수가 없으면 구역을 뺀다 */
async function Shelf({ title, load }: { title: string; load: () => Promise<PerfumeListItem[]> }) {
  const perfumes = await load();
  if (perfumes.length === 0) return null;

  return (
    <section className={`${page} ${styles.shelf}`}>
      <h2>{title}</h2>
      <CatalogGrid perfumes={perfumes} />
    </section>
  );
}

export default function Home() {
  return (
    <>
      {/* DB를 읽는 구역은 Suspense 로 감싸서 따로 불러온다 (Cache Components) */}
      <Suspense fallback={<div className={styles.loading} />}>
        <Families />
      </Suspense>
      <Suspense>
        <Shelf title="추천 향수" load={getRecommendedPerfumes} />
      </Suspense>
      <Suspense>
        <Shelf title="신상품" load={getNewPerfumes} />
      </Suspense>

      <div className={`${catalog.catalog} ${styles.guides}`}>
        <Link href="/dupes">
          <div>
            <strong>이미 좋아하는 향수가 있다면</strong>
            <p>노트가 비슷하고 용량당 가격이 더 낮은 향수를 찾아 드려요.</p>
          </div>
          <span>듀프 찾기 →</span>
        </Link>
        <Link href="/quiz">
          <div>
            <strong>아직 취향을 잘 모르겠다면</strong>
            <p>향과 계절, 지속력, 가격대. 네 가지만 답하면 돼요.</p>
          </div>
          <span>취향 테스트 →</span>
        </Link>
      </div>
    </>
  );
}
