"use client";
// 메인 첫 화면: 추천 향수의 노트 색 배경 위에 소개 문구와 시향지를 보여 준다
import Link from "next/link";
import type { CSSProperties } from "react";
import PerfumeBlotter from "./blotter/PerfumeBlotter";
import { notePalette } from "./blotter/notePalette";
import FamilyShadow from "./visual/FamilyShadow";
import type { PerfumeListItem } from "@/lib/types";
import styles from "./HomeHero.module.css";

type HomeHeroProps = {
  /** 시향지로 보여 줄 향수와 투명 사진. 없으면 문구만 보인다 */
  perfume?: PerfumeListItem;
  cutout?: string | null;
};

export default function HomeHero({ perfume, cutout }: HomeHeroProps) {
  const palette = perfume && notePalette({
    top: perfume.top_notes, middle: perfume.middle_notes, base: perfume.base_notes,
  });
  const colors = palette && {
    "--hero-a": palette.tones[0], "--hero-b": palette.tones[1], "--hero-c": palette.tones[2],
    "--hero-light": palette.light, "--deep": palette.deep,
  };

  return (
    <section className={styles.hero} style={colors as CSSProperties | undefined}>
      {perfume && (
        <div className={styles.shadow} aria-hidden="true">
          <FamilyShadow
            families={perfume.scent_families}
            className={styles.branch}
            lowerClassName={styles.lower}
          />
        </div>
      )}
      <div className={styles.inner}>
        <div className={styles.copy}>
          <h1>
            좋아하는 향,
            <br />더 싸게 찾기
          </h1>
          <p>노트가 비슷한 향수를 10ml당 가격으로 비교해요</p>
          <Link href="/products" className={styles.cta}>향수 둘러보기</Link>
        </div>
        {perfume && cutout && (
          <div className={styles.visual}>
            <PerfumeBlotter
              id={perfume.id}
              src={cutout}
              alt={`${perfume.brand_name} ${perfume.name}`}
              families={perfume.scent_families}
              top={perfume.top_notes}
              middle={perfume.middle_notes}
              base={perfume.base_notes}
              background="transparent"
              sizes="(max-width: 740px) 90vw, 45vw"
            />
            <Link href={`/products/${perfume.id}`} className={styles.caption}>
              {perfume.brand_name} · {perfume.name} →
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
