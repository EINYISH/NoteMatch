"use client";
// 상품 상세의 첫 화면: 노트 색 배경, 향조 그림자, 시향지, 노트 버튼을 한 선택 상태로 묶는다.
// 구매 버튼과 듀프 링크는 부모가 children 으로 넘긴다.

import Link from "next/link";
import { useMemo, useState, type CSSProperties, type ReactNode } from "react";
import PerfumeBlotter from "@/components/perfume/blotter/PerfumeBlotter";
import { notePalette } from "@/components/perfume/blotter/notePalette";
import PerfumeImage from "@/components/perfume/PerfumeImage";
import FamilyShadow from "@/components/perfume/visual/FamilyShadow";
import type { PerfumeDetail } from "@/lib/perfumes";
import { stages, type NoteStage } from "@/components/perfume/visual/types";
import styles from "./ProductStage.module.css";

type ProductStageProps = {
  perfume: {
    id: number;
    name: string;
    brand_name: string;
    description: string | null;
    volume_ml: number;
    image_url: string | null;
    scent_families: string[];
    top_notes: string[];
    middle_notes: string[];
    base_notes: string[];
  } & Pick<PerfumeDetail, "suits" | "moods" | "occasions" | "seasons" | "longevity">;
  /** 투명 배경 사진. 없으면 기존 상품 사진을 보여 준다 */
  cutout: string | null;
  soldOut: boolean;
  /** 노트 아래에 들어갈 가격, 구매 버튼, 듀프 링크 */
  children: ReactNode;
};

// 노트가 하나도 없는 상품의 배경
const neutral = {
  tones: ["#d9d4cc", "#c4bcb3", "#998e83"],
  deep: "#342d28",
  light: "#f6f4ef",
};

export default function ProductStage({ perfume, cutout, soldOut, children }: ProductStageProps) {
  const { top_notes: top, middle_notes: middle, base_notes: base } = perfume;
  const notes = useMemo(() => ({ top, middle, base }), [top, middle, base]);
  const palette = useMemo(() => notePalette(notes) ?? neutral, [notes]);
  const [pinned, setPinned] = useState<NoteStage | null>(null);
  const [hover, setHover] = useState<NoteStage | null>(null);
  const active = hover ?? pinned;
  const alt = `${perfume.brand_name} ${perfume.name}`;
  // 값이 없는 줄은 보여 주지 않는다
  const guide = [
    ["어울리는 사람", perfume.suits],
    ["분위기", perfume.moods.join(" · ")],
    ["계절", perfume.seasons.join(" · ")],
    ["장소·상황", perfume.occasions.join(" · ")],
    ["지속력", perfume.longevity],
  ].filter(([, value]) => value);

  return (
    <section className={styles.detail} style={colors(palette, active)} aria-label={alt}>
      <div className={styles.atmosphere} aria-hidden="true">
        <div className={styles.wash} />
        <div className={styles.shade} />
        <FamilyShadow
          families={perfume.scent_families}
          className={styles.branch}
          lowerClassName={`${styles.branch} ${styles.lower}`}
        />
      </div>

      <div className={styles.stage}>
        <Link href="/products" className={styles.back}>
          <Arrow d="M21 12H3m7-7-7 7 7 7" />
          향수 목록
        </Link>

        <div className={styles.still}>
          {cutout ? (
            <PerfumeBlotter
              className={styles.blotter}
              id={perfume.id}
              src={cutout}
              alt={alt}
              families={perfume.scent_families}
              top={top}
              middle={middle}
              base={base}
              background="transparent"
              sizes="(max-width: 740px) 100vw, 55vw"
              activeNote={active}
            />
          ) : (
            <PerfumeImage
              src={perfume.image_url}
              alt={alt}
              sizes="(max-width: 740px) 80vw, 40vw"
              eager
              className={styles.photo}
            />
          )}
          {soldOut && <span className={styles.soldOut}>품절</span>}
        </div>

        <div className={styles.info}>
          <p className={styles.maker}>{perfume.brand_name}</p>
          <h1>{perfume.name}</h1>
          <p className={styles.subtitle}>
            {perfume.scent_families.join(" · ")}
            <span>
              {perfume.scent_families.length > 0 && " · "}
              {perfume.volume_ml}ml
            </span>
          </p>
          {perfume.description && <p className={styles.desc}>{perfume.description}</p>}
          <dl className={styles.guide}>
            {guide.map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>

          <div className={styles.profile}>
            <div className={styles.row}>
              <h2>향 노트</h2>
              <button
                type="button"
                className={styles.blend}
                disabled={!pinned}
                onClick={() => setPinned(null)}
              >
                {pinned ? "전체 색상 보기" : "노트를 눌러 색을 바꿔보세요"}
              </button>
            </div>
            <div className={styles.swatches}>
              {stages.map((stage, i) => (
                <button
                  type="button"
                  key={stage}
                  className={styles.note}
                  style={{ "--tone": palette.tones[i] } as CSSProperties}
                  disabled={notes[stage].length === 0}
                  aria-pressed={active === stage}
                  onPointerEnter={(e) => {
                    if (e.pointerType === "mouse") setHover(stage);
                  }}
                  onPointerLeave={() => setHover(null)}
                  onClick={() => {
                    setHover(null);
                    setPinned(pinned === stage ? null : stage);
                  }}
                >
                  <i />
                  <small>{stage.toUpperCase()}</small>
                  {notes[stage].join(" · ") || "미등록"}
                </button>
              ))}
            </div>
          </div>

          {children}
        </div>
      </div>
    </section>
  );
}

// 단계를 고르면 그 노트의 색으로 화면 전체를 물들인다. 시안의 light() 와 같은 비율이다.
function colors({ tones, deep, light }: typeof neutral, active: NoteStage | null) {
  let [a, b, c] = tones;
  let paper = light;
  if (active) {
    const tone = tones[stages.indexOf(active)];
    const mix = (percent: number, other: string) =>
      `color-mix(in srgb, ${tone} ${percent}%, ${other})`;
    [a, b, c, paper] = [mix(74, "white"), tone, mix(65, deep), mix(15, "white")];
  }
  return {
    "--wash-a": a, "--wash-b": b, "--wash-c": c, "--wash-light": paper, "--deep": deep,
  } as CSSProperties;
}

function Arrow({ d }: { d: string }) {
  return (
    <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}
