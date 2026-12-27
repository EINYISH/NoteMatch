// 1:1 비교표: 가격, 용량, 향조, 향의 흐름(노트 색), 단계별 노트. 두 향수에 모두 있는 노트는 채워서 표시한다
import Link from "next/link";
import { notePalette } from "@/components/perfume/blotter/notePalette";
import { PerfumeTile } from "@/components/perfume/catalog/CatalogGrid";
import catalog from "@/components/perfume/catalog/Catalog.module.css";
import { sharedNotes, unitPrice } from "@/lib/similarity";
import type { DupeItem } from "@/lib/types";
import styles from "./Dupe.module.css";

const LAYERS = [
  { key: "top_notes", label: "탑" },
  { key: "middle_notes", label: "미들" },
  { key: "base_notes", label: "베이스" },
] as const;

const won = (value: number) => `${Math.round(value).toLocaleString("ko-KR")}원`;

export default function CompareTable({ origin, dupe }: { origin: DupeItem; dupe: DupeItem }) {
  const sides = [
    { perfume: origin, role: "기준 향수", shared: sharedNotes(origin, dupe) },
    { perfume: dupe, role: "비교 향수", shared: sharedNotes(dupe, origin) },
  ];
  const facts = [
    { label: "가격", value: (p: DupeItem) => won(p.price) },
    { label: "용량", value: (p: DupeItem) => `${p.volume_ml}ml` },
    { label: "10ml당", value: (p: DupeItem) => won(unitPrice(p) * 10) },
    { label: "향조", value: (p: DupeItem) => p.scent_families.join(" · ") || "미등록" },
  ];

  return (
    <table className={styles.table}>
      <thead>
        <tr>
          <td />
          {sides.map(({ perfume, role }) => (
            <th key={perfume.id} scope="col">
              <Link href={`/products/${perfume.id}`} className={catalog.product}>
                <PerfumeTile perfume={perfume} />
                <span className={catalog.brand}>{role} · {perfume.brand_name}</span>
                <span className={catalog.name}>{perfume.name}</span>
                <span className={styles.more}>상품 보기 →</span>
              </Link>
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {facts.map(({ label, value }) => (
          <tr key={label}>
            <th scope="row">{label}</th>
            {sides.map(({ perfume }) => <td key={perfume.id}>{value(perfume)}</td>)}
          </tr>
        ))}
        <tr>
          <th scope="row">향의 흐름</th>
          {sides.map(({ perfume }) => <td key={perfume.id}><Flow perfume={perfume} /></td>)}
        </tr>
        {LAYERS.map(({ key, label }) => (
          <tr key={key}>
            <th scope="row">{label}</th>
            {sides.map(({ perfume, shared }) => (
              <td key={perfume.id}>
                <Notes notes={perfume[key]} shared={shared} />
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

// 탑에서 베이스로 변하는 향을 상품 상세와 같은 노트 색으로 잇는다. 한 단계뿐이면 한 가지 색이다
function Flow({ perfume }: { perfume: DupeItem }) {
  const palette = notePalette({
    top: perfume.top_notes, middle: perfume.middle_notes, base: perfume.base_notes,
  });
  const steps = LAYERS.flatMap(({ key, label }, i) =>
    palette && perfume[key].length > 0 ? [{ label, tone: palette.tones[i] }] : [],
  );
  if (steps.length === 0) return <span className={styles.none}>등록된 노트가 없어요</span>;

  // 각 색이 아래 이름의 가운데에 오게 놓는다
  const stops = steps.map(({ tone }, i) => `${tone} ${((i + 0.5) / steps.length) * 100}%`);
  const background =
    steps.length === 1 ? steps[0].tone : `linear-gradient(to right in oklab, ${stops.join(", ")})`;
  return (
    <div className={styles.flow}>
      <span className={styles.band} style={{ background }} aria-hidden="true" />
      {steps.map(({ label }) => <span key={label}>{label}</span>)}
    </div>
  );
}

function Notes({ notes, shared }: { notes: string[]; shared: string[] }) {
  if (notes.length === 0) return <span className={styles.none}>등록된 노트가 없어요</span>;
  return (
    <ul className={styles.notes}>
      {notes.map((note) => {
        const isShared = shared.includes(note);
        return (
          <li key={note} className={isShared ? styles.shared : undefined}>
            {note}
            {isShared && <span className="sr-only"> (겹침)</span>}
          </li>
        );
      })}
    </ul>
  );
}
