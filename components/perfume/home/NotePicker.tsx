"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, type CSSProperties, type ReactNode } from "react";
import { measureBottle } from "@/components/perfume/visual/bottle";
import styles from "./NotePicker.module.css";

export type PickerFamily = {
  name: string;
  color: string;
  colors: string[];
  notes: string[];
  bottle: { src: string; alt: string; id: number; cutout: boolean } | null;
};

// 원료 사진은 한 장의 스프라이트로 제공한다. 색상은 이미지와 따로 JSON에서 가져온다.
const familyArt: Record<string, number> = {
  "플로럴": 0, "우디": 1, "프레시·머스크": 2, "구르망": 3,
  "시트러스": 4, "프루티": 5, "그린": 6,
};

type Props = { families: PickerFamily[]; initial?: string; results: ReactNode[] };

export default function NotePicker({ families, initial, results }: Props) {
  const [name, setName] = useState(initial);
  const selected = Math.max(0, families.findIndex((family) => family.name === name));
  const family = families[selected];
  if (!family) return null;
  const tile = familyArt[family.name] ?? 7;
  const color = {
    "--note": family.color,
    "--accent-2": family.colors[1] ?? family.color,
    "--accent-3": family.colors[2] ?? family.color,
    "--tile-x": `${(tile % 4) * 100 / 3}%`,
    "--tile-y": `${Math.floor(tile / 4) * 100}%`,
  } as CSSProperties;

  return (
    <div style={color}>
      <section className={styles.hero}>
        <div className={styles.inner}>
          <div className={styles.copy}>
            <h1 lang="en">Find your<br />signature scent.</h1>
            <p className={styles.subtitle}>어떤 향에 끌리세요?</p>
            <div role="group" aria-label="향조 고르기" className={styles.families}>
              {families.map((item, i) => (
                <button key={item.name} type="button" aria-pressed={i === selected}
                  onClick={() => setName(item.name)} style={{ "--swatch": item.color } as CSSProperties}>
                  <span className={styles.swatch} aria-hidden="true" />
                  {item.name}
                </button>
              ))}
            </div>
            <div className={styles.noteLine} aria-live="polite">
              {family.notes.map((note, i) => (
                <span key={note}><i aria-hidden="true" style={{ backgroundColor: family.colors[i] }} />{note}</span>
              ))}
            </div>
            <Link href={`/products?family=${encodeURIComponent(family.name)}`} className={styles.cta}>
              향수 둘러보기 <span aria-hidden="true">→</span>
            </Link>
          </div>
          <div className={styles.scene}>
            <div className={styles.atmosphere} aria-hidden="true" />
            <div className={styles.ingredient} aria-hidden="true" />
            <div className={styles.prism} aria-hidden="true" />
            {family.bottle && (
              <Link key={`${family.name}-${family.bottle.id}`} href={`/products/${family.bottle.id}`} className={styles.featured}>
                <Bottle {...family.bottle} />
                <span className={styles.productLabel}>{family.bottle.alt} <span aria-hidden="true">↗</span></span>
              </Link>
            )}
          </div>
        </div>
      </section>
      <div aria-live="polite">{results[selected]}</div>
    </div>
  );
}

// 팀이 이미 구현한 투명 여백 계산을 유지해 상품 사진의 실제 병 크기를 맞춘다.
const BOX = { width: 250, height: 340 };
function Bottle({ src, alt, cutout }: NonNullable<PickerFamily["bottle"]>) {
  const [frame, setFrame] = useState<CSSProperties>({ inset: 0 });
  const [failed, setFailed] = useState(false);
  function fit(image: HTMLImageElement) {
    if (!cutout) return;
    const bounds = measureBottle(image);
    if (!bounds) return;
    const { naturalWidth, naturalHeight } = image;
    const scale = Math.min(BOX.width / (bounds.width * naturalWidth), BOX.height / (bounds.height * naturalHeight));
    const width = naturalWidth * scale, height = naturalHeight * scale;
    setFrame({
      width: `${width / BOX.width * 100}%`, height: `${height / BOX.height * 100}%`,
      left: `${(0.5 - (bounds.x + bounds.width / 2) * width / BOX.width) * 100}%`,
      top: `${(1 - (bounds.y + bounds.height) * height / BOX.height) * 100}%`,
    });
  }
  return (
    <div className={`${styles.bottle} ${cutout ? "" : styles.opaque}`}>
      {!failed && <div style={frame}>
        <Image src={src} alt={alt} fill sizes="(max-width: 740px) 45vw, 360px"
          loading="eager" onLoad={(e) => fit(e.currentTarget)} onError={() => setFailed(true)} />
      </div>}
    </div>
  );
}
