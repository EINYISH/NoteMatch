import catalog from "./catalog.json";

export type Note = {
  id: string;
  name: string;
  color: string;
  grain: number;
  aliases?: string[];
  review?: string;
  sectionId: string;
  groupId: string;
};

// 표기 정리는 등록된 전체 이름을 조회할 때만 사용한다. 부분 일치로 병합하지 않는다.
const key = (value: string) => value.normalize("NFC").replace(/\s+/g, "").toLowerCase();
const byName = new Map<string, Note>();
const byId = new Map<string, Note>();
const groupTerms = new Map<string, string[]>();

for (const section of catalog.sections) {
  for (const group of section.groups) {
    const main = group.notes.find((note) => note.name === group.name);
    if (group.kind === "variants") {
      groupTerms.set(group.id, [group.name, ...(main?.aliases ?? [])]);
    }
    for (const item of group.notes) {
      const note: Note = { ...item, sectionId: section.id, groupId: group.id };
      if (byId.has(note.id)) throw new Error("중복 노트 ID " + note.id);
      byId.set(note.id, note);
      for (const name of [note.name, ...(note.aliases ?? [])]) {
        const normalized = key(name);
        const existing = byName.get(normalized);
        if (existing && existing.id !== note.id) throw new Error("노트 별칭 중복 " + name);
        byName.set(normalized, note);
      }
    }
  }
}

export function resolveNote(raw: string): Note | undefined {
  return byName.get(key(raw));
}

// 세부 이름으로 저장된 상품도 그룹의 대표 검색어로 찾을 수 있게 한다.
export function noteSearchTerms(raw: string): string[] {
  const note = resolveNote(raw);
  if (!note) return [raw];
  return [...new Set([note.name, ...(note.aliases ?? []), ...(groupTerms.get(note.groupId) ?? [])])];
}

export { catalog };
