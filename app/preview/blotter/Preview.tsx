"use client";

import { useState } from "react";
import PerfumeBlotter from "@/components/perfume/blotter/PerfumeBlotter";
import { inkFor, recipe } from "@/components/perfume/blotter/mapping";
import { stages, type NoteStage } from "@/components/perfume/visual/types";
import { noteSearchTerms } from "@/lib/notes";
import styles from "./Preview.module.css";

export type Sample = Record<NoteStage, string[]> & {
  id: number;
  name: string;
  brand: string;
  src: string | null;
  families: string[];
  baseline: boolean;
};
const combination = (p: Sample) => [...new Set(p.families)].sort().join("|");
const normalize = (s: string) => s.toLowerCase().replace(/\s+/g, "");

export default function Preview({ items }: { items: Sample[] }) {
  const [group, setGroup] = useState("all");
  const [query, setQuery] = useState("");
  const [id, setId] = useState<number | null>(null);
  const [fixed, pin] = useState<NoteStage | null>(null);
  const [transparent, setTransparent] = useState(true);
  const all = items.filter((p) => p.src);
  const original = all.filter((p) => p.baseline);
  const known = new Set(original.map(combination));
  const added = all.filter((p) => !p.baseline);
  const reference = original.find((p) => p.id === 22)?.src;
  const groups = [
    { key: "all", label: "전체 누끼", rows: all },
    { key: "added", label: "새 누끼", rows: added },
    { key: "novel", label: "새 향조 조합", rows: added.filter((p) => !known.has(combination(p))) },
    { key: "review", label: "사진 검토", rows: added.filter((p) => [57, 69].includes(p.id)) },
    { key: "control", label: "공통 병", rows: reference ? items.filter((p) => !p.baseline) : [] },
  ];
  const rows = groups.find((g) => g.key === group)?.rows ?? all;
  const matches = rows.filter((p) =>
    normalize(
      [p.brand, p.name, p.id, ...p.families,
        ...stages.flatMap((key) => p[key].flatMap(noteSearchTerms))].join(" "),
    ).includes(normalize(query)),
  );
  const index = Math.max(
    0,
    matches.findIndex((p) => p.id === id),
  );
  const current = matches[index];
  function step(delta: number) {
    setId(matches[(index + delta + matches.length) % matches.length].id);
  }
  return (
    <main
      className={styles.lab}
      onKeyDown={(e) => {
        if (e.key === "Escape") pin(null);
      }}
    >
      <header>
        <strong>NoteMatch</strong>
        <span>시향지 미리보기</span>
        <div className={styles.groups}>
          {groups.map((g) => (
            <button
              key={g.key}
              disabled={!g.rows.length}
              aria-pressed={g.key === group}
              onClick={() => {
                setGroup(g.key);
                setId(null);
                setQuery("");
              }}
            >
              {g.label} {g.rows.length}
            </button>
          ))}
        </div>
      </header>
      <div className={styles.toolbar}>
        <input
          type="search"
          value={query}
          aria-label="향수 검색"
          placeholder="상품명, 브랜드, 향조, 노트"
          onChange={(e) => setQuery(e.currentTarget.value)}
        />
        <select
          aria-label="향수 선택"
          disabled={!current}
          value={current?.id ?? ""}
          onChange={(e) => setId(Number(e.currentTarget.value))}
        >
          {matches.map((p) => (
            <option key={p.id} value={p.id}>
              {p.brand} · {p.name}
            </option>
          ))}
        </select>
        <nav aria-label="향수 이동">
          <button disabled={matches.length < 2} aria-label="이전 향수" onClick={() => step(-1)}>
            ←
          </button>
          <span>
            {current ? index + 1 : 0} / {matches.length}
          </span>
          <button disabled={matches.length < 2} aria-label="다음 향수" onClick={() => step(1)}>
            →
          </button>
        </nav>
        <label className={styles.background}>
          <input
            type="checkbox"
            checked={transparent}
            onChange={(e) => setTransparent(e.currentTarget.checked)}
          />
          투명 배경
        </label>
      </div>
      {group === "control" && (
        <p className={styles.tip}>
          필로시코스 병으로 고정하고 선택한 상품의 향조와 노트를 적용합니다.
        </p>
      )}
      {current ? (
        <SampleView
          key={group + current.id}
          item={current}
          src={group === "control" ? reference : current.src}
          fixed={fixed}
          transparent={transparent}
          pin={pin}
        />
      ) : (
        <div className={styles.empty}>
          검색 결과가 없어요. <button onClick={() => setQuery("")}>검색 초기화</button>
        </div>
      )}
    </main>
  );
}

function SampleView({
  item,
  src,
  fixed,
  transparent,
  pin,
}: {
  item: Sample;
  src?: string | null;
  fixed: NoteStage | null;
  transparent: boolean;
  pin: (k: NoteStage | null) => void;
}) {
  const [hover, setHover] = useState<NoteStage | null>(null);
  const config = recipe(item.families);
  const selected = fixed && item[fixed].length ? fixed : null;
  const active = hover ?? selected;
  function select(k: NoteStage | null) {
    pin(k);
    setHover(null);
  }
  return (
    <article data-product={item.id}>
      <PerfumeBlotter
        id={item.id}
        src={src ?? null}
        alt={item.brand + " " + item.name}
        families={item.families}
        top={item.top}
        middle={item.middle}
        base={item.base}
        background={transparent ? "transparent" : "studio"}
        controls
        activeNote={active}
        onNoteHover={setHover}
        onNoteSelect={select}
      />
      <aside>
        <div className={styles.brand}>
          {item.brand}
          <span>#{item.id}</span>
        </div>
        <h1>{item.name}</h1>
        <div className={styles.families}>
          {item.families.map((f) => (
            <span key={f}>{f}</span>
          ))}
        </div>
        <div className={styles.motifs}>
          <span>
            {config.first && config.first + " · "}{config.outer}
          </span>
          {config.inside && (
            <>
              <i>＋</i>
              <span>
                {config.last} · {config.inside}
              </span>
            </>
          )}
        </div>
        <div className={styles.heading}>
          <b>향 노트</b>
          <button onClick={() => select(null)} disabled={!active}>
            시향지 초기화
          </button>
        </div>
        {stages.map((k) => {
          const ink = inkFor(item[k]);
          const background = ink
            ? "linear-gradient(130deg,rgb(" + ink.a + ") 32%,rgb(" + ink.b + ") 69%)"
            : undefined;
          return (
            <button
              key={k}
              className={styles.note}
              data-active={k === active}
              aria-pressed={k === selected}
              disabled={!ink}
              onPointerEnter={(e) => {
                if (e.pointerType === "mouse" && ink) setHover(k);
              }}
              onPointerLeave={() => setHover(null)}
              onPointerCancel={() => setHover(null)}
              onClick={() => select(k)}
            >
              <i style={{ background }} />
              <small>{k.toUpperCase()}</small>
              <span>{ink ? item[k].map((name) => name.trim()).filter(Boolean).join(" · ") : "등록된 노트 없음"}</span>
            </button>
          );
        })}
        <p className={styles.tip}>
          병의 위·가운데·아래에 마우스를 올려 보세요.
          <br />
          노트를 누르면 향수를 바꿔도 같은 단계로 비교할 수 있어요.
        </p>
        {item.id === 57 && <p className={styles.tip}>검토용 사진 · 분리된 뚜껑을 제거했습니다.</p>}
        {item.id === 69 && <p className={styles.tip}>검토용 사진 · 신형 용기입니다.</p>}
      </aside>
    </article>
  );
}
