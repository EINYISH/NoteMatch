import { resolveNote } from "@/lib/notes";
import { stages, type NoteStage } from "../visual/types";

type Notes = Record<NoteStage, string[]>;

// 별칭과 중복을 제거한 뒤 등록된 순서대로 세 원료까지만 그린다.
// 원본 배열은 전체 노트와 듀프 비교에서 그대로 사용한다.
function select(raw: string[]) {
  const names = raw.map(name => resolveNote(name)?.name ?? name.trim());
  return [...new Set(names.filter(Boolean))].slice(0, 3);
}

export function detailNotes(notes: Notes) {
  const selected = { top: select(notes.top), middle: select(notes.middle), base: select(notes.base) };
  const available = stages.filter(stage => selected[stage].length > 0);
  const layers = available.map(stage => {
    const colors = selected[stage].map(name => resolveNote(name)?.color).filter(c => c !== undefined);
    return colors.length ? colors : ["#AC917C"];
  });
  return { selected, available, layers };
}

// 시안에서 별도 보정한 사진은 사용하지 않는다. 실제 누끼가 생기면 다시 시향지로 표시한다.
const photoOnly = new Set([4, 7, 8, 10, 11, 12, 14, 16, 82]);
export function canShowBlotter(id: number, cutout: string | null, original: string | null) {
  return !!cutout && !(cutout === original && photoOnly.has(Number(id)));
}
