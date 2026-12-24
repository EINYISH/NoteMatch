"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import PerfumeBlotter from "@/components/perfume/blotter/PerfumeBlotter";
import styles from "@/components/perfume/blotter/PerfumeBlotter.module.css";
import { stages } from "@/components/perfume/blotter/mapping";
import type { NoteStage } from "@/components/perfume/visual/PerfumeVisual";
import type { Sample } from "../Preview";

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

export default function DesignPreview({ html, catalog }: { html: string; catalog: Catalog }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [target, setTarget] = useState<Target | null>(null);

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
        const item = catalog[detail.querySelector("h1")?.textContent ?? ""];
        setTarget(slot && item?.src ? { slot, item } : null);
      });
      observer.observe(detail, { childList: true });
      doc.querySelector<HTMLButtonElement>(".product")?.click();
    }
    iframe.addEventListener("load", mount);
    iframe.srcdoc = html;
    return () => {
      observer?.disconnect();
      iframe.removeEventListener("load", mount);
    };
  }, [html, catalog]);

  return (
    <>
      <iframe
        ref={frame}
        title="NoteMatch 최종 디자인 시안"
        style={{ width: "100%", height: "100dvh", border: 0 }}
      />
      {target && createPortal(<Blotter {...target} />, target.slot)}
    </>
  );
}

function Blotter({ slot, item }: Target) {
  const [hover, setHover] = useState<NoteStage | null>(null);
  const [pinned, setPinned] = useState<NoteStage | null>(null);
  const active = hover ?? pinned;

  useEffect(() => {
    const doc = slot.ownerDocument;
    const controller = new AbortController();
    const options = { signal: controller.signal };
    doc.querySelectorAll<HTMLButtonElement>("#detail [data-note]").forEach((button) => {
      const note = stages[Number(button.dataset.note)] ?? null;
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
  }, [slot]);

  useEffect(() => {
    // 시안 자체의 색 혼합, 배경 전환, 초기화 버튼을 그대로 사용한다.
    const view = slot.ownerDocument.defaultView;
    if (view && "light" in view && typeof view.light === "function") {
      view.light(active ? stages.indexOf(active) : -1);
    }
  }, [slot, active]);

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
