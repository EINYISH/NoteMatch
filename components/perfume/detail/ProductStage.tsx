"use client";
// 상품 상세의 첫 화면: 노트 색 배경, 향조 그림자, 시향지, 노트 버튼을 한 선택 상태로 묶는다.
// 구매 버튼과 듀프 링크는 부모가 children 으로 넘긴다.

import Link from "next/link";
import { useEffect, useRef, useMemo, useState, type CSSProperties, type ReactNode } from "react";
import PerfumeBlotter from "@/components/perfume/blotter/PerfumeBlotter";
import { notePalette } from "@/components/perfume/blotter/notePalette";
import PerfumeImage from "@/components/perfume/PerfumeImage";
import FamilyShadow from "@/components/perfume/visual/FamilyShadow";
import type { PerfumeDetail } from "@/lib/perfumes";
import { stages, type NoteStage } from "@/components/perfume/visual/types";
import { resolveNote } from "@/lib/notes";
import { titles, captions } from "./copy";
import { detailNotes } from "./notes";
import { createWash } from "./watercolor";
import settings from "./wash.json";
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

function Wash({ layers, active }: { layers: string[][]; active: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const engine = useRef<ReturnType<typeof createWash>>(undefined);
  const current = useRef(active);
  useEffect(() => {
    // 노트가 없는 단계(-1)에서는 지금 배경을 그대로 둔다
    if (active < 0) return;
    current.current = active;
    engine.current?.select(active);
  }, [active]);
  useEffect(() => {
    const mobile = matchMedia("(max-width: 740px)");
    function setup() {
      engine.current?.stop();
      engine.current = createWash(canvas.current!, layers, mobile.matches);
      engine.current?.select(current.current);
    }
    setup();
    mobile.addEventListener("change", setup);
    return () => {
      mobile.removeEventListener("change", setup);
      engine.current?.stop();
    };
  }, [layers]);
  return <div className={styles.wash}><canvas ref={canvas} /></div>;
}

export default function ProductStage({ perfume, cutout, soldOut, children }: ProductStageProps) {
  const { top_notes: top, middle_notes: middle, base_notes: base } = perfume;
  const notes = useMemo(() => ({ top, middle, base }), [top, middle, base]);
  const alt = `${perfume.brand_name} ${perfume.name}`;
  // 값이 없는 줄은 보여 주지 않는다
  const guide = [
    ["어울리는 사람", perfume.suits],
    ["분위기", perfume.moods.join(" · ")],
    ["계절", perfume.seasons.join(" · ")],
    ["장소·상황", perfume.occasions.join(" · ")],
    ["지속력", perfume.longevity],
  ].filter(([, value]) => value);

  const { selected, available, layers } = useMemo(() => detailNotes(notes), [notes]);
  const palette = useMemo(() => notePalette(selected), [selected]);
  const [pinned, pin] = useState<NoteStage>(available.includes("middle") ? "middle" : available[0] ?? "top");
  const [hover, preview] = useState<NoteStage | null>(null);
  const [cycling, play] = useState(false);
  const [zoom, magnify] = useState(false);
  const [failed, setFailed] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const dialog = useRef<HTMLDialogElement>(null);
  const active = hover ?? pinned;
  const index = available.indexOf(active);
  const count = available.length;
  const title = titles[perfume.name];
  const showBottle = !!cutout && !failed;

  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    if (!cycling || hover || count < 2) return;
    const next = window.setTimeout(() => {
      if (document.hidden) play(false);
      else pin(available[(index + 1) % count]);
    }, settings.transitionMs + settings.holdMs);
    return () => clearTimeout(next);
  }, [cycling, hover, count, index, available]);

  function point(stage: NoteStage | null) {
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => preview(stage), stage ? 115 : 85);
  }
  function choose(stage: NoteStage | null) {
    clearTimeout(timer.current);
    preview(null);
    play(false);
    if (stage) pin(stage);
  }
  function step(by: number) {
    choose(stages[(stages.indexOf(active) + by + stages.length) % stages.length]);
  }

  return (
    <section
      className={styles.detail}
      aria-label={alt}
      style={{
        "--deep": palette?.deep ?? "#342d28",
        "--ink": layers[index]?.[0] ?? "#AC917C",
      } as CSSProperties}
      onKeyDown={event => { if (event.key === "Escape") magnify(false); }}
    >
      <div className={styles.atmosphere} aria-hidden="true">
        {count > 0 && <Wash layers={layers} active={index} />}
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

        <div className={styles.tools}>
          {count > 1 && (
            <button type="button" aria-pressed={cycling} onClick={() => {
              if (cycling) play(false);
              else {
                choose(available[(index + 1) % count]);
                play(true);
              }
            }}>{cycling ? "Ⅱ 멈춤" : "▷ 자동 시향"}</button>
          )}
          {showBottle && count > 0 && (
            <button type="button" aria-pressed={zoom} onClick={() => magnify(!zoom)}>
              {zoom ? "축소" : "시향지 확대"}
            </button>
          )}
          {count > 0 && (
            <button type="button" onClick={() => {
              choose(pinned);
              dialog.current?.showModal();
            }}>전체 노트</button>
          )}
        </div>
        <div className={styles.still} data-zoom={zoom || undefined}>
          {showBottle ? (
            <PerfumeBlotter
              className={styles.blotter}
              id={perfume.id}
              src={cutout}
              alt={alt}
              families={perfume.scent_families}
              {...selected}
              guided
              onNoteSelect={choose}
              onNoteHover={point}
              onPhotoError={() => {
                setFailed(true);
                magnify(false);
                choose(pinned);
              }}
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
          <h1 className={title ? styles.english : undefined}>{title || perfume.name}</h1>
          <p className={styles.subtitle}>
            {title && perfume.name + " · "}{perfume.scent_families.join(" · ")}
            <span>{perfume.scent_families.length > 0 && " · "}{perfume.volume_ml}ml</span>
          </p>
          {perfume.description && <p className={styles.desc}>{perfume.description}</p>}
          {failed && <p role="alert">향수 사진을 표시할 수 없어요.</p>}
          {count > 0 && (
            <section className={styles.profile} aria-label="향 노트">
              {!showBottle && (
                <div className={styles.tabs} role="group" aria-label="향 노트 선택">
                  {stages.map(k => (
                    <button key={k} type="button" aria-pressed={active === k}
                      onClick={() => choose(k)}>{k.toUpperCase()}</button>
                  ))}
                </div>
              )}
              <div className={styles.heading}>
                <span>0{stages.indexOf(active) + 1}　/　{active.toUpperCase()} NOTE</span>
                <div className={styles.stepper}>
                  {[-1, 1].map(by => (
                    <button type="button" key={by} onClick={() => step(by)}
                      aria-label={by < 0 ? "이전 노트" : "다음 노트"}>
                      <Arrow d={by < 0 ? "M15 4L7 12L15 20" : "M9 4L17 12L9 20"} />
                    </button>
                  ))}
                </div>
              </div>
              <div className={styles.stack} aria-live="polite" aria-atomic="true">
                {stages.map(k => {
                  const [lead, ...more] = selected[k];
                  if (!lead) {
                    return (
                      <div className={styles.copy} key={k} aria-hidden={k !== active}>
                        <p className={styles.sensory}>등록된 노트 정보가 없어요.</p>
                      </div>
                    );
                  }
                  return (
                    <div className={styles.copy} key={k} aria-hidden={k !== active}>
                      <h2 className={lead.length > 10 ? styles.long : undefined}>{lead}</h2>
                      {more.length > 0 && <p className={styles.companions}>{more.join(" · ")}</p>}
                      {captions[lead] && <p className={styles.sensory}>{captions[lead]}</p>}
                    </div>
                  );
                })}
              </div>
            </section>
          )}
          {guide.length > 0 && <dl className={styles.guide}>
            {guide.map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>}

          {children}
        </div>
      </div>
      <dialog className={styles.dialog} ref={dialog} aria-label="전체 향 노트">
        <form method="dialog"><button aria-label="닫기">×</button></form>
        <h2>{perfume.name}</h2>
        {stages.map((k, i) => (
          <div key={k}>
            <button type="button" disabled={!selected[k].length} onClick={() => {
              choose(k);
              dialog.current?.close();
            }}>{["탑", "미들", "베이스"][i]} 노트</button>
            <span>{notes[k].length ? notes[k].map((name, j) => {
              const note = resolveNote(name);
              return <span key={j}>{j > 0 && " · "}
                {note && selected[k].includes(note.name) ? <strong>{name}</strong> : name}
              </span>;
            }) : "미등록"}</span>
          </div>
        ))}
        {stages.some(k => notes[k].length > 3) && <p>굵은 글씨로 표시한 원료의 색을 사용했어요.</p>}
      </dialog>
    </section>
  );
}

function Arrow({ d }: { d: string }) {
  return (
    <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}
