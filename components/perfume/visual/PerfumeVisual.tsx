"use client";

import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import { measureBottle, type Bottle } from "./bottle";
import { layerFor, motionFor, type Layer } from "./profile";
import { animateLayer } from "./render";
import styles from "./PerfumeVisual.module.css";

const stages = ["top", "middle", "base"] as const;
export type NoteStage = (typeof stages)[number];

export type PerfumeVisualProps = {
  src: string | null;
  alt: string;
  families: string[];
  top: string[];
  middle: string[];
  base: string[];
  /** 외부 노트 버튼의 선택 또는 미리보기 상태 */
  activeNote?: NoteStage | null;
  className?: string;
  sizes?: string;
};

export default function PerfumeVisual({ src, ...props }: PerfumeVisualProps) {
  if (!src) return null;
  // 다른 상품으로 넘어갈 때 이전 사진의 좌표와 포인터 상태를 버린다.
  return <BottleImage key={src} src={src} {...props} />;
}

function BottleImage({
  src, alt, families, top, middle, base, activeNote = null, className,
  sizes = "(min-width: 768px) 50vw, 100vw",
}: PerfumeVisualProps & { src: string }) {
  const [photo, setPhoto] = useState<{ ratio: number; bottle: Bottle } | null>(null);
  const [hover, setHover] = useState<NoteStage | null>(null);
  const motion = useMemo(() => motionFor(families), [families]);
  const layers = useMemo(() => ({
    top: layerFor(top), middle: layerFor(middle), base: layerFor(base),
  }), [top, middle, base]);

  // 병에서 손을 떼면 부모가 선택한 노트로 돌아간다.
  const active = hover ?? activeNote;
  const bottle = photo?.bottle;

  return (
    <div className={[styles.visual, className].filter(Boolean).join(" ")}>
      <Image
        src={src}
        alt={alt}
        fill
        loading="eager"
        sizes={sizes}
        draggable={false}
        style={{ objectFit: "contain" }}
        onLoad={({ currentTarget: image }) => {
          const bounds = measureBottle(image);
          setPhoto(bounds ? { ratio: image.naturalWidth / image.naturalHeight, bottle: bounds } : null);
        }}
        onError={() => setPhoto(null)}
      />
      {photo && bottle && (
        <div className={styles.overlay} aria-hidden="true">
          <div className={styles.photo} style={{
            width: `min(100cqw, ${100 * photo.ratio}cqh)`,
            aspectRatio: photo.ratio,
          }}>
            <div className={styles.body} style={{
              left: bottle.x * 100 + "%",
              top: (bottle.y + bottle.height * 0.24) * 100 + "%",
              width: bottle.width * 100 + "%",
              height: bottle.height * 74 + "%",
            }}>
              {stages.map((stage) => (
                <div
                  key={stage}
                  className={layers[stage] ? styles.zone : undefined}
                  onPointerEnter={() => setHover(stage)}
                  onPointerLeave={() => setHover(null)}
                  onPointerCancel={() => setHover(null)}
                  onPointerUp={(event) => {
                    if (event.pointerType === "touch") setHover(null);
                  }}
                />
              ))}
              {stages.map((stage, index) => layers[stage] && (
                <NoteEffect
                  key={stage}
                  index={index}
                  active={active === stage}
                  motion={motion}
                  layer={layers[stage]}
                  light={bottle.light}
                />
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const fadeMs = 900;

function NoteEffect({ index, active, motion, layer, light }: {
  index: number;
  active: boolean;
  motion: number[];
  layer: Layer;
  light: boolean;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [mounted, setMounted] = useState(active);
  if (active && !mounted) setMounted(true);

  // 퇴장 중에도 같은 흐름을 그린다. 도중에 돌아오면 제거 예약만 취소한다.
  useEffect(() => {
    if (!mounted || active) return;
    const timeout = window.setTimeout(() => setMounted(false), fadeMs);
    return () => window.clearTimeout(timeout);
  }, [active, mounted]);

  useEffect(() => {
    if (mounted && canvas.current) {
      return animateLayer(canvas.current, motion, layer, light);
    }
  }, [mounted, motion, layer, light]);

  if (!mounted) return null;
  return (
    <canvas
      ref={canvas}
      width={184}
      height={146}
      className={styles.effect}
      style={{
        top: ((index + 0.5) / 3) * 100 + "%",
        mixBlendMode: light ? "multiply" : "screen",
        opacity: active ? (light ? 0.41 : 0.37) : 0,
        transitionDuration: active ? "200ms" : fadeMs + "ms",
      }}
    />
  );
}
