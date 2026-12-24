"use client";

import Image from "next/image";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { measureBottle } from "../visual/bottle";
import type { NoteStage, PerfumeVisualProps } from "../visual/PerfumeVisual";
import { inkFor, placement, recipe, stages, type Ink } from "./mapping";
import { createPainter, type BlotterBackground } from "./paint";
import styles from "./PerfumeBlotter.module.css";

export type PerfumeBlotterProps = PerfumeVisualProps & {
  id: number;
  background?: BlotterBackground;
  useDictionary?: boolean;
  onNoteSelect?: (note: NoteStage | null) => void;
  onNoteHover?: (note: NoteStage | null) => void;
  /** 비교 화면에서만 재생 막대를 표시한다. */
  controls?: boolean;
};

export default function PerfumeBlotter({ src, ...props }: PerfumeBlotterProps) {
  if (!src) return null;
  return <Scene key={props.id + ":" + src} src={src} {...props} />;
}

type Frame = { ink: Ink | null; t: number; fade: number };
const fadeDuration = 0.9;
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
  onNoteHover,
  controls = false,
  background = "studio",
  useDictionary = false,
  className,
  sizes = "640px",
}: PerfumeBlotterProps & { src: string }) {
  const config = useMemo(() => recipe(families), [families]);
  const inks = useMemo(
    () => ({
      top: inkFor(top, useDictionary),
      middle: inkFor(middle, useDictionary),
      base: inkFor(base, useDictionary),
    }),
    [top, middle, base, useDictionary],
  );
  const [photo, setPhoto] = useState<{
    image: HTMLImageElement;
    box: ReturnType<typeof placement>;
  } | null>(null);
  const [failed, setFailed] = useState(false);
  const [hover, setHover] = useState<NoteStage | null>(null);
  const [pinned, setPinned] = useState<NoteStage | null>(null);
  const [pausedInk, setPausedInk] = useState<Ink | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const range = useRef<HTMLInputElement>(null);
  const output = useRef<HTMLOutputElement>(null);
  const painter = useRef<ReturnType<typeof createPainter> | null>(null);
  const clock = useRef<Frame>({ ink: null, t: 0, fade: 0 });
  const chosen = hover ?? (activeNote === undefined ? pinned : activeNote);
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
    painter.current = createPainter(canvas.current, photo.image, id, photo.box, config);
    return () => {
      painter.current = null;
    };
  }, [photo, config, id]);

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

  function point(note: NoteStage | null) {
    setHover(note);
    onNoteHover?.(note);
    if (note && note !== active) setPausedInk(null);
  }
  function select(note: NoteStage | null) {
    point(null);
    setPinned(note);
    onNoteSelect?.(note);
    setPausedInk(null);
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
      data-stage={active ?? "dry"}
      onKeyDown={(e) => {
        if (e.key === "Escape") select(null);
      }}
    >
      <div
        className={styles.stage}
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
          onError={() => setFailed(true)}
          onLoad={({ currentTarget: image }) => {
            const bounds = measureBottle(image);
            if (!bounds) {
              setFailed(true);
              return;
            }
            setPhoto({ image, box: placement(bounds, image.naturalWidth, image.naturalHeight) });
          }}
        />
        <canvas ref={canvas} width={1200} height={880} aria-hidden="true" />
        {failed ? (
          <p role="alert">향수 사진을 표시할 수 없어요.</p>
        ) : !box ? (
          <p>향수 사진 불러오는 중…</p>
        ) : (
          <div
            className={styles.zones}
            style={{
              left: box.x / 6 + "%",
              width: box.w / 6 + "%",
              top: (box.y + 0.24 * box.h) / 4.4 + "%",
              height: (0.74 * box.h) / 4.4 + "%",
            }}
          >
            {stages.map((k) => (
              <button
                type="button"
                key={k}
                aria-label={"향수병 " + k.toUpperCase()}
                aria-pressed={k === active}
                disabled={!inks[k]}
                onPointerEnter={(e) => {
                  if (e.pointerType === "mouse" && inks[k]) point(k);
                }}
                onPointerLeave={() => point(null)}
                onPointerCancel={() => point(null)}
                onClick={() => select(k)}
              />
            ))}
          </div>
        )}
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
