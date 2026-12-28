"use client";
// 기획전의 "모두 보기" 버튼: 처음에 숨겨 둔 나머지 향수를 열고 접는다
import { useId, useRef, useState, type ReactNode } from "react";
import styles from "./Exhibition.module.css";

export default function MorePerfumes({ label, children }: { label: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const id = useId();

  function toggle() {
    setOpen(!open);
    // 접으면 화면이 크게 줄어들므로 그 브랜드의 처음으로 돌아간다
    if (open) button.current?.closest("section")?.scrollIntoView();
  }

  return (
    <>
      <div id={id} hidden={!open}>{children}</div>
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={toggle}
        className={styles.more}
      >
        {open ? "접기" : label}
      </button>
    </>
  );
}
