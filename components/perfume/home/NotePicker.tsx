"use client";
// 메인 첫 화면: 노트를 고르면 배경색, 시향지, 향수병과 아래 향수 목록이 함께 바뀐다
import Image from "next/image";
import { useState, type CSSProperties, type ReactNode } from "react";
import { measureBottle } from "@/components/perfume/visual/bottle";
import styles from "./NotePicker.module.css";

export type PickerNote = {
  name: string;
  color: string;
  /** 물든 시향지 사진 */
  image: string;
  /** 시향지 앞에 놓을 향수의 투명 사진 */
  bottle: { src: string; alt: string };
};

type NotePickerProps = {
  notes: PickerNote[];
  /** 처음에 골라 둘 노트. 없으면 첫 번째 */
  initial?: string;
  /** 노트마다 아래에 보여 줄 향수 목록. notes 와 순서가 같다 */
  results: ReactNode[];
};

export default function NotePicker({ notes, initial, results }: NotePickerProps) {
  const [name, setName] = useState(initial);
  const selected = Math.max(0, notes.findIndex((note) => note.name === name));
  const color = { "--note": notes[selected].color } as CSSProperties;

  return (
    <div style={color}>
      <section className={styles.hero}>
        <div className={styles.inner}>
          <div className={styles.copy}>
            <h1>
              어떤 노트에
              <br />끌리세요?
            </h1>
            <div role="group" aria-label="노트 고르기" className={styles.notes}>
              {notes.map((note, i) => (
                <button
                  key={note.name}
                  type="button"
                  aria-pressed={i === selected}
                  onClick={() => setName(note.name)}
                >
                  <span style={{ background: note.color }} />
                  {note.name}
                </button>
              ))}
            </div>
          </div>

          <div className={styles.scene}>
            <div className={styles.paper} aria-hidden="true">
              {notes.map((note, i) => (
                <Image
                  key={note.name}
                  src={note.image}
                  alt=""
                  fill
                  sizes="(max-width: 900px) 190px, 264px"
                  loading="eager"
                  className={i === selected ? styles.shown : undefined}
                />
              ))}
              <div className={styles.print}>
                <strong>{notes[selected].name}</strong>
                <span>NoteMatch</span>
              </div>
            </div>
            {notes.map((note, i) => (
              <Bottle key={note.name} {...note.bottle} shown={i === selected} />
            ))}
          </div>
        </div>
      </section>

      <div aria-live="polite">
        {results.map((result, i) => (
          <div key={notes[i].name} hidden={i !== selected}>
            {result}
          </div>
        ))}
      </div>
    </div>
  );
}

// 병을 놓는 칸의 비율. NotePicker.module.css 의 .bottle 크기와 같다
const BOX = { width: 250, height: 340 };

/** 사진마다 투명 여백이 달라서, 여백을 뺀 병의 크기와 바닥을 칸에 맞춘다. 재기 전에는 사진을 칸 바닥에 맞춰 보여 준다 */
function Bottle({ src, alt, shown }: PickerNote["bottle"] & { shown: boolean }) {
  const [frame, setFrame] = useState<CSSProperties>({ inset: 0 });
  const [failed, setFailed] = useState(false);

  function fit(image: HTMLImageElement) {
    const bounds = measureBottle(image);
    if (!bounds) return;
    const { naturalWidth, naturalHeight } = image;
    const scale = Math.min(
      BOX.width / (bounds.width * naturalWidth),
      BOX.height / (bounds.height * naturalHeight),
    );
    const width = naturalWidth * scale, height = naturalHeight * scale;
    setFrame({
      width: `${(width / BOX.width) * 100}%`,
      height: `${(height / BOX.height) * 100}%`,
      left: `${(0.5 - ((bounds.x + bounds.width / 2) * width) / BOX.width) * 100}%`,
      top: `${(1 - ((bounds.y + bounds.height) * height) / BOX.height) * 100}%`,
    });
  }

  return (
    <div className={`${styles.bottle} ${shown && !failed ? styles.shown : ""}`} aria-hidden={!shown}>
      <div style={frame}>
        <Image
          src={src}
          alt={alt}
          fill
          sizes="(max-width: 900px) 240px, 400px"
          loading="eager"
          onLoad={(e) => fit(e.currentTarget)}
          onError={() => setFailed(true)}
        />
      </div>
    </div>
  );
}
