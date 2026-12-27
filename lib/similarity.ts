// 듀프 찾기: 노트 구성으로 두 향수의 유사도(0~100)를 계산한다. DB 조회는 하지 않는다.
//
// 1. 비슷한 노트를 대표 노트로 묶는다 (lib/notes/base-notes.json. 화면 색상용 분류와는 별개다)
// 2. 단계 비중(탑 25, 미들 35, 베이스 40)을 그 단계의 노트 수로 나눠 노트마다 점수를 준다
// 3. 희귀도 ln(전체 향수 수 ÷ 그 노트가 든 향수 수)를 곱한다
// 4. 노트 점수를 코사인 유사도로 비교하고 100을 곱한다
import { resolveNote } from "@/lib/notes";
import baseNotes from "@/lib/notes/base-notes.json";
import type { Perfume } from "@/lib/types";

type NoteSet = Pick<Perfume, "top_notes" | "middle_notes" | "base_notes">;
type Candidate = NoteSet & Pick<Perfume, "price" | "volume_ml">;

const WEIGHTS = { top_notes: 25, middle_notes: 35, base_notes: 40 } as const;
const STAGES = ["top_notes", "middle_notes", "base_notes"] as const;

/** 판매가가 이 금액(원)보다 낮은 향수를 듀프로 본다. 기준을 바꾸려면 여기만 고친다 */
export const DUPE_PRICE_LIMIT = 70_000;

/** 이 유사도(%)보다 낮으면 듀프로 보지 않는다 */
const MIN_SCORE = 15;
const MAX_DUPES = 4;

const baseOf = new Map(
  Object.entries(baseNotes).flatMap(([base, names]) => names.map((name) => [name, base] as const)),
);

function toBase(raw: string) {
  const name = resolveNote(raw)?.name ?? raw;
  return baseOf.get(name) ?? name;
}

const allNotes = (perfume: NoteSet) => STAGES.flatMap((stage) => perfume[stage]);
const baseSet = (perfume: NoteSet) => new Set(allNotes(perfume).map(toBase));

/** 듀프 찾기의 후보인지 판매가로 정한다 */
export const isDupe = ({ price }: Pick<Perfume, "price">) => price < DUPE_PRICE_LIMIT;

/** 1ml당 가격 */
export const unitPrice = ({ price, volume_ml }: Pick<Perfume, "price" | "volume_ml">) =>
  price / volume_ml;

/** 대표 노트별 희귀도. 모든 향수에 든 노트는 0이 된다 */
function rarity(all: NoteSet[]) {
  const counts = new Map<string, number>();
  for (const perfume of all) {
    for (const note of baseSet(perfume)) counts.set(note, (counts.get(note) ?? 0) + 1);
  }
  return new Map([...counts].map(([note, count]) => [note, Math.log(all.length / count)]));
}

function noteScores(perfume: NoteSet, rare: Map<string, number>) {
  const scores = new Map<string, number>();
  for (const stage of STAGES) {
    const share = WEIGHTS[stage] / perfume[stage].length;
    for (const note of perfume[stage].map(toBase)) {
      scores.set(note, (scores.get(note) ?? 0) + share * (rare.get(note) ?? 0));
    }
  }
  return scores;
}

function cosine(a: Map<string, number>, b: Map<string, number>) {
  let dot = 0;
  for (const [note, score] of a) dot += score * (b.get(note) ?? 0);
  const size = Math.hypot(...a.values()) * Math.hypot(...b.values());
  return size > 0 ? (100 * dot) / size : 0;
}

/** 두 향수의 유사도. all 은 희귀도를 셀 전체 향수로, 두 향수도 들어 있어야 한다 */
export function comparePerfumes(a: NoteSet, b: NoteSet, all: NoteSet[]) {
  const rare = rarity(all);
  return cosine(noteScores(a, rare), noteScores(b, rare));
}

/** 듀프 중 1ml당 가격이 target 보다 낮은 것을 유사도가 높은 순으로. 듀프의 듀프는 찾지 않는다 */
export function findDupes<T extends Candidate>(target: Candidate, all: T[]) {
  if (isDupe(target)) return [];
  const rare = rarity(all);
  const scores = noteScores(target, rare);
  return all
    .filter((perfume) => isDupe(perfume) && unitPrice(perfume) < unitPrice(target))
    .map((perfume) => ({ perfume, score: cosine(scores, noteScores(perfume, rare)) }))
    .filter(({ score }) => score >= MIN_SCORE)
    .sort((a, b) => b.score - a.score)
    .slice(0, MAX_DUPES);
}

/** perfume 의 노트 중 other 와 대표 노트가 같은 것. 상품에 적힌 이름으로 돌려준다 */
export function sharedNotes(perfume: NoteSet, other: NoteSet) {
  const others = baseSet(other);
  return [...new Set(allNotes(perfume).filter((note) => others.has(toBase(note))))];
}
