// 듀프 찾기: 두 향수의 유사도(0~100)를 계산한다. DB 조회는 하지 않는다.
//
// 유사도 = 겹치는 노트 수 ÷ 두 향수의 전체 노트 수 × 100
// 블랙 체리와 사워 체리처럼 비슷한 노트는 같은 노트로 센다 (lib/notes/base-notes.json. 화면 색상용 분류와는 별개다)
// 노트 단계를 공개하지 않는 향수가 있어 탑, 미들, 베이스는 나누지 않는다
import { resolveNote } from "@/lib/notes";
import baseNotes from "@/lib/notes/base-notes.json";
import type { Perfume } from "@/lib/types";

type NoteSet = Pick<Perfume, "top_notes" | "middle_notes" | "base_notes">;
type Candidate = NoteSet & Pick<Perfume, "price" | "volume_ml">;

const STAGES = ["top_notes", "middle_notes", "base_notes"] as const;

/** 판매가가 이 금액(원)보다 낮은 향수를 듀프로 본다. 기준을 바꾸려면 여기만 고친다 */
export const DUPE_PRICE_LIMIT = 70_000;

/** 이 유사도(%)보다 낮으면 듀프로 보지 않는다 */
const MIN_SCORE = 10;
const MAX_DUPES = 4;
const MAX_ORIGINALS = 3;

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

/** 두 향수의 유사도: 전체 노트 중 겹치는 노트의 비율(%) */
export function comparePerfumes(a: NoteSet, b: NoteSet) {
  const notes = baseSet(a);
  const others = baseSet(b);
  const total = new Set([...notes, ...others]).size;
  const shared = [...notes].filter((note) => others.has(note)).length;
  return total > 0 ? (100 * shared) / total : 0;
}

/** candidates 중 target 과 비슷한 것을 유사도가 높은 순으로. 같으면 1ml당 가격이 낮은 것부터 */
function findSimilar<T extends Candidate>(target: NoteSet, candidates: T[], limit: number) {
  return candidates
    .map((perfume) => ({ perfume, score: comparePerfumes(target, perfume) }))
    .filter(({ score }) => score >= MIN_SCORE)
    .sort((a, b) => b.score - a.score || unitPrice(a.perfume) - unitPrice(b.perfume))
    .slice(0, limit);
}

/** 듀프 중 1ml당 가격이 target 보다 낮은 것을 유사도가 높은 순으로. 듀프의 듀프는 찾지 않는다 */
export function findDupes<T extends Candidate>(target: Candidate, all: T[]) {
  if (isDupe(target)) return [];
  const cheaper = all.filter((p) => isDupe(p) && unitPrice(p) < unitPrice(target));
  return findSimilar(target, cheaper, MAX_DUPES);
}

/** findDupes 의 반대 방향: 듀프인 target 보다 1ml당 가격이 높은 오리지널을 유사도가 높은 순으로 */
export function findOriginals<T extends Candidate>(target: Candidate, all: T[]) {
  if (!isDupe(target)) return [];
  const pricier = all.filter((p) => !isDupe(p) && unitPrice(p) > unitPrice(target));
  return findSimilar(target, pricier, MAX_ORIGINALS);
}

/** perfume 의 노트 중 other 와 대표 노트가 같은 것. 상품에 적힌 이름으로 돌려준다 */
export function sharedNotes(perfume: NoteSet, other: NoteSet) {
  const others = baseSet(other);
  return [...new Set(allNotes(perfume).filter((note) => others.has(toBase(note))))];
}
