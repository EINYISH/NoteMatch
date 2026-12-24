"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import PerfumeBlotter from "@/components/perfume/blotter/PerfumeBlotter";
import styles from "@/components/perfume/blotter/PerfumeBlotter.module.css";
import { stages, type NoteStage } from "@/components/perfume/visual/types";
import type { Sample } from "../Preview";
import FamilyShadow from "@/components/perfume/visual/FamilyShadow";
import { notePalette } from "@/components/perfume/blotter/notePalette";

type Catalog = Record<string, Sample | null>;
type Target = { slot: HTMLElement; item: Sample };

// 원본 시안의 전역 스타일과 앱 스타일을 분리하고, 시향지 모듈의 규칙만 옮긴다.
function previewStyles() {
  const classes = Object.values(styles).map((name) => "." + CSS.escape(name));
  const rules = Array.from(document.styleSheets)
    .filter((sheet) => !sheet.href || new URL(sheet.href).origin === location.origin)
    .flatMap((sheet) => Array.from(sheet.cssRules, (rule) => rule.cssText))
    .filter((rule) => classes.some((name) => rule.includes(name)));
  return rules.join("\n") + `
    /* light()가 매번 교체하는 그라데이션은 그대로 보이고, 유지되는 부모에서 색을 전환한다. */
    @property --a { syntax: "<color>"; inherits: true; initial-value: transparent }
    @property --b { syntax: "<color>"; inherits: true; initial-value: transparent }
    @property --c { syntax: "<color>"; inherits: true; initial-value: transparent }
    @property --light { syntax: "<color>"; inherits: true; initial-value: transparent }
    .atmosphere { transition: --a .45s, --b .45s, --c .45s, --light .45s }
    .wash { animation: none }
    .cast { display: contents }
    .cast .branch {
      opacity: .26; filter: blur(clamp(5px, .53vw, 10px)); overflow: visible;
      animation-duration: 16s;
    }
    .cast .branch[data-shadow="cedar"], .cast .branch[data-side="cedar"] { filter: blur(clamp(4px, .4vw, 8px)) }
    .cast .branch.lower { opacity: .19; filter: blur(13px); bottom: -9% }
    @media (max-width: 740px) {
      .cast .branch { opacity: .22; filter: blur(4px) }
    }
    .info:has(.palette) { position: relative }
    .palette {
      position: absolute; right: 0; top: -7px; display: flex; padding: 3px;
      border-radius: 20px; background: #ffffff80; border: 1px solid #0001;
    }
    .palette button { border-radius: 16px; font-weight: 600; font-size: 12px; padding: 4px 12px }
    .palette button[aria-pressed=true] { background: var(--deep); color: white }
    @media (max-width: 740px) {
      .palette { top: -5px }
      .palette button { font-size: 11px; padding: 3px 9px }
    }
    .still { container-type: size; min-width: 0 }
    .still:has(.blotter) > .object { display: none }
    .still > .blotter { flex: none; width: min(116cqw, 136cqh) }
    .still .blotter img { filter: none }
    @media (max-width: 740px) {
      .still { padding-top: 48px }
      .still > .blotter { width: min(112cqw, 136cqh) }
    }
  `;
}

type Props = {
  html: string;
  catalog: Catalog;
  compare: boolean;
  initialId?: number;
};

export default function DesignPreview({ html, catalog, compare, initialId }: Props) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [target, setTarget] = useState<Target | null>(null);
  const [auto, setAuto] = useState(true);
  const [pinned, setPinned] = useState<NoteStage | null>(null);
  const info = target?.slot.parentElement?.querySelector(".info");
  const cast = target?.slot.closest("#detail")?.querySelector(".cast");

  useEffect(() => {
    const iframe = frame.current!;
    let observer: MutationObserver | undefined;
    function mount() {
      const doc = iframe.contentDocument;
      const detail = doc?.querySelector("#detail");
      if (!doc || !detail) return;
      const style = doc.createElement("style");
      style.textContent = previewStyles();
      doc.head.append(style);
      // show()는 상품 이동 때마다 상세 DOM 전체를 교체한다.
      observer?.disconnect();
      observer = new MutationObserver(() => {
        const slot = detail.querySelector<HTMLElement>(".still");
        const key = slot?.dataset.product ?? detail.querySelector("h1")?.textContent;
        const item = key ? catalog[key] : null;
        if (!initialId) setPinned(null);
        setTarget(slot && item?.src ? { slot, item } : null);
      });
      observer.observe(detail, { childList: true });
      const start = initialId && doc.querySelector<HTMLButtonElement>(
        `.product[data-product="${initialId}"]`,
      );
      (start || doc.querySelector<HTMLButtonElement>(".product"))?.click();
    }
    iframe.addEventListener("load", mount);
    iframe.srcdoc = html;
    return () => {
      observer?.disconnect();
      iframe.removeEventListener("load", mount);
    };
  }, [html, catalog, initialId]);

  return (
    <>
      <iframe
        ref={frame}
        title="NoteMatch 최종 디자인 시안"
        style={{ width: "100%", height: "100dvh", border: 0 }}
      />
      {target && cast && createPortal(
        <FamilyShadow families={target.item.families} className="branch" lowerClassName="branch lower" />,
        cast,
      )}
      {compare && info && createPortal(
        <div className="palette" role="group" aria-label="배경색 비교">
          <button type="button" aria-pressed={!auto} onClick={() => setAuto(false)}>
            시안 색
          </button>
          <button type="button" aria-pressed={auto} onClick={() => setAuto(true)}>
            노트 색
          </button>
        </div>,
        info,
      )}
      {target && createPortal(
        <Blotter
          {...target}
          auto={compare && auto}
          pinned={pinned}
          setPinned={setPinned}
        />,
        target.slot,
      )}
    </>
  );
}

type BlotterProps = Target & {
  auto: boolean;
  pinned: NoteStage | null;
  setPinned: React.Dispatch<React.SetStateAction<NoteStage | null>>;
};

function Blotter({ slot, item, auto, pinned, setPinned }: BlotterProps) {
  const [hover, setHover] = useState<NoteStage | null>(null);
  const active = hover ?? (pinned && item[pinned].length ? pinned : null);
  const palette = useMemo(() => auto ? notePalette(item) : null, [auto, item]);

  useEffect(() => {
    const doc = slot.ownerDocument;
    const controller = new AbortController();
    const options = { signal: controller.signal };
    doc.querySelectorAll<HTMLButtonElement>("#detail [data-note]").forEach((button) => {
      const note = stages[Number(button.dataset.note)] ?? null;
      if (note && button.disabled) return;
      if (note) {
        button.addEventListener("pointerenter", (e) => {
          if (e.pointerType === "mouse") setHover(note);
        }, options);
        button.addEventListener("pointerleave", () => setHover(null), options);
      }
      button.addEventListener("click", (e) => {
        // 시안의 document 클릭 핸들러가 같은 노트를 두 번 전환하지 않게 한다.
        e.stopPropagation();
        setHover(null);
        setPinned((current) => current === note ? null : note);
      }, options);
    });
    return () => controller.abort();
  }, [slot, setPinned]);

  useLayoutEffect(() => {
    const detail = slot.closest<HTMLElement>("#detail");
    if (!palette || !detail) return;
    const buttons = detail.querySelectorAll<HTMLElement>(".note");
    const original = Array.from(buttons, (button) => button.style.getPropertyValue("--tone"));
    buttons.forEach((button, i) => button.style.setProperty("--tone", palette.tones[i]));
    return () => buttons.forEach((button, i) => button.style.setProperty("--tone", original[i]));
  }, [slot, palette]);

  useLayoutEffect(() => {
    // 시안의 선택 표시와 초기화 동작을 유지하고, 비교 모드에서만 같은 혼합 비율로 색을 대입한다.
    const view = slot.ownerDocument.defaultView;
    const index = active ? stages.indexOf(active) : -1;
    if (view && "light" in view && typeof view.light === "function") {
      view.light(index);
    }
    const detail = slot.closest<HTMLElement>("#detail");
    if (!palette || !detail) return;
    const { tones, deep, light } = palette;
    const tone = tones[index];
    const mix = (other: string, percent: number) =>
      `color-mix(in srgb, ${tone} ${percent}%, ${other})`;
    const colors = active
      ? [mix("white", 74), tone, mix(deep, 65), deep, mix("white", 15)]
      : [...tones, deep, light];
    ["a", "b", "c", "deep", "light"].forEach((key, i) =>
      detail.style.setProperty("--" + key, colors[i]),
    );
  }, [slot, active, palette]);

  return (
    <PerfumeBlotter
      className="blotter"
      id={item.id}
      src={item.src}
      alt={item.brand + " " + item.name}
      families={item.families}
      top={item.top}
      middle={item.middle}
      base={item.base}
      background="transparent"
      sizes="(max-width: 740px) 100vw, 55vw"
      activeNote={active}
      onNoteHover={setHover}
      onNoteSelect={setPinned}
    />
  );
}
