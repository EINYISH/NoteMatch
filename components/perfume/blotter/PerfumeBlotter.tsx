"use client";

import Image from "next/image";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { measureBottle } from "../visual/bottle";
import { guidesFor } from "./guides";
import { stages, type NoteStage, type VisualProps } from "../visual/types";
import { inkFor, placement, recipe, type Ink } from "./mapping";
import { createPainter, scene, type BlotterBackground } from "./paint";
import styles from "./PerfumeBlotter.module.css";

export type PerfumeBlotterProps = VisualProps & {
  id: number;
  background?: BlotterBackground;
  onNoteSelect?: (note: NoteStage | null) => void;
  /** 상세 화면에서만 병 윤곽과 원료별 공간 배색을 사용한다. */
  guided?: boolean;
  onNoteHover?: (note: NoteStage | null) => void;
  onPhotoError?: () => void;
  /** 비교 화면에서만 재생 막대를 표시한다. */
  controls?: boolean;
};

export default function PerfumeBlotter({ src, ...props }: PerfumeBlotterProps) {
  if (!src) return null;
  return <Scene key={props.id + ":" + src} src={src} {...props} />;
}

type Frame = { ink: Ink | null; t: number; fade: number };
const fadeDuration = 0.45;
function Scene({
  id,
  src,
  alt,
  families,
  top,
  middle,
  base,
  activeNote,
  onNoteSelect,
  guided = false,
  onNoteHover,
  onPhotoError,
  controls = false,
  background = "studio",
  className,
  sizes = "640px",
}: PerfumeBlotterProps & { src: string }) {
  const config = useMemo(() => recipe(families), [families]);
  const inks = useMemo(
    () => ({
      top: inkFor(top),
      middle: inkFor(middle),
      base: inkFor(base),
    }),
    [top, middle, base],
  );
  const [photo, setPhoto] = useState<{
    image: HTMLImageElement;
    guides?: ReturnType<typeof guidesFor>;
    box: ReturnType<typeof placement>;
  } | null>(null);
  const [failed, setFailed] = useState(false);
  const [pinned, setPinned] = useState<NoteStage | null>(null);
  const [pausedInk, setPausedInk] = useState<Ink | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const range = useRef<HTMLInputElement>(null);
  const output = useRef<HTMLOutputElement>(null);
  const painter = useRef<ReturnType<typeof createPainter> | null>(null);
  const clock = useRef<Frame>({ ink: null, t: 0, fade: 0 });
  const chosen = activeNote === undefined ? pinned : activeNote;
  const active = chosen && inks[chosen] ? chosen : null;
  const ink = active ? inks[active] : null;
  const paused = !!ink && ink === pausedInk;
  const first = stages.find((k) => inks[k]);
  const { duration } = config;
  const box = photo?.box;
  const ready = !!box && !failed;

  // 배경을 전환해도 종이, 병, 향조별 선판을 재사용한다.
  useEffect(() => {
    if (!photo || !canvas.current) return;
    painter.current = createPainter(canvas.current, photo.image, id, photo.box, config, guided);
    return () => {
      painter.current = null;
    };
  }, [photo, config, id, guided]);

  const draw = useCallback(() => {
    const { t, ink, fade } = clock.current;
    const pos = Math.min(t, duration);
    const a = Math.max(0, 1 - fade / fadeDuration);
    painter.current?.(ink, t, a * a * (3 - 2 * a), background);
    if (range.current) range.current.value = String(pos);
    if (output.current) output.current.value = pos.toFixed(2) + " / " + duration.toFixed(2) + " s";
  }, [duration, background]);

  useEffect(() => {
    if (!ready || !canvas.current) return;
    const c = clock.current;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0,
      last: number | null = null,
      visible = true;
    if (ink) {
      if (ink !== c.ink) c.t = motion.matches ? duration : 0;
      c.ink = ink;
      c.fade = 0;
    }
    function tick(now: number) {
      last ??= now;
      const dt = (now - last) / 1000;
      if (dt >= 0.031) {
        last = now;
        c.t += dt;
        if (!ink) c.fade += dt;
        if (c.fade >= fadeDuration) {
          c.ink = null;
          c.t = 0;
          c.fade = 0;
        }
        draw();
      }
      if (c.ink) frame = requestAnimationFrame(tick);
    }
    function sync() {
      cancelAnimationFrame(frame);
      last = null;
      if (motion.matches && (!ink || !paused)) {
        c.ink = ink;
        c.t = ink ? duration : 0;
        c.fade = 0;
      }
      draw();
      if (c.ink && (!paused || !ink) && !motion.matches && !document.hidden && visible)
        frame = requestAnimationFrame(tick);
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    observer.observe(canvas.current);
    sync();
    document.addEventListener("visibilitychange", sync);
    motion.addEventListener("change", sync);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", sync);
      motion.removeEventListener("change", sync);
    };
  }, [ready, photo, id, config, ink, paused, duration, controls, draw]);

  function select(note: NoteStage | null) {
    setPinned(note);
    onNoteSelect?.(note);
    setPausedInk(null);
  }
  function fail() {
    setFailed(true);
    onPhotoError?.();
  }
  function seek(t: number, pause: boolean) {
    const k = active ?? first;
    if (!k || !ready) return;
    select(k);
    setPausedInk(pause ? inks[k] : null);
    Object.assign(clock.current, { ink: inks[k], t, fade: 0 });
    draw();
  }
  return (
    <div
      className={className}
      style={photo?.guides?.style}
      data-stage={active ?? "dry"}
      onKeyDown={(e) => {
        if (e.key === "Escape") select(null);
      }}
    >
      <div
        className={styles.stage}
        data-guided={guided || undefined}
        style={{ aspectRatio: scene.width / scene.height }}
        data-background={background}
        data-state={failed ? "error" : ready ? "ready" : "loading"}
      >
        <Image
          src={src}
          alt={alt}
          className={styles.source}
          fill
          sizes={sizes}
          loading="eager"
          draggable={false}
          onError={fail}
          onLoad={({ currentTarget: image }) => {
            const bounds = measureBottle(image);
            if (!bounds) {
              fail();
              return;
            }
            const box = placement(bounds, image.naturalWidth, image.naturalHeight);
            setPhoto({ image, box, guides: guided ? guidesFor(image, id, box) : undefined });
          }}
        />
        <canvas ref={canvas} width={scene.width * scene.scale} height={scene.height * scene.scale} aria-hidden="true" />
        {failed ? (
          <p role="alert">향수 사진을 표시할 수 없어요.</p>
        ) : !box ? (
          <p>향수 사진 불러오는 중…</p>
        ) : photo?.guides && first ? (
          <div role="group" aria-label="향수병에서 향 노트 선택">
            {/* 노트가 없는 단계도 버튼은 보여 준다. 고르면 시향지는 마른 상태가 된다 */}
            {stages.map((k, i) => (
              <button
                key={k}
                type="button"
                className={styles.mark}
                style={photo.guides?.buttons[i]}
                aria-label={["탑", "미들", "베이스"][i] + " 노트 " + (inks[k]?.names.join(", ") ?? "등록된 정보 없음")}
                aria-pressed={k === chosen}
                onPointerEnter={e => { if (e.pointerType === "mouse") onNoteHover?.(k); }}
                onPointerLeave={() => onNoteHover?.(null)}
                onPointerCancel={() => onNoteHover?.(null)}
                onClick={() => select(k)}
              >
                <span className={styles.leader}><span>{["Top", "Middle", "Base"][i]}</span><i /></span>
              </button>
            ))}
          </div>
        ) : null}
      </div>
      {controls && (
        <div className={styles.timebar}>
          <button
            type="button"
            onClick={() => seek(0, false)}
            disabled={!ready || !first}
            aria-label="처음부터 재생"
          >
            ↻
          </button>
          <button
            type="button"
            className={styles.play}
            disabled={!ready || !first}
            onClick={() => (active ? setPausedInk(paused ? null : ink) : seek(0, false))}
          >
            {!active ? "시향하기" : paused ? "재생" : "일시정지"}
          </button>
          <input
            aria-label="번짐 진행 시간"
            type="range"
            ref={range}
            disabled={!ready || !first}
            min="0"
            max={duration.toFixed(2)}
            step="0.01"
            defaultValue={0}
            onInput={(e) => seek(e.currentTarget.valueAsNumber, true)}
          />
          <output ref={output} aria-live="off">
            0.00 / {duration.toFixed(2)} s
          </output>
        </div>
      )}
    </div>
  );
}
