import { blotterPhoto } from "@/components/perfume/blotter/photo";
import { resolveNote } from "@/lib/notes";
import { SCENT_FAMILIES } from "@/lib/validators";
import type { PerfumeListItem } from "@/lib/types";

// 대표 노트는 팀의 NoteCriteria 자료 기준. 순서는 디자인의 중심색 우선이다.
// HEX를 고정하지 않아 catalog.json 수정 시 상세 화면과 같은 원본 색을 사용한다.
const FAMILY_NOTES: Record<string, string[]> = {
  "플로럴": ["로즈", "오렌지 블라썸", "화이트 머스크"],
  "우디": ["우디 노트", "베티버", "오크모스"],
  "프레시·머스크": ["알데하이드", "머스크", "시트러스"],
  "구르망": ["바닐라", "프랄린", "통카 빈"],
  "시트러스": ["만다린", "그레이프프루트", "오렌지"],
  "프루티": ["블랙커런트", "리치", "터키쉬 로즈"],
  "그린": ["그린 노트", "월계수 잎", "무화과"],
};

export function homeFamilies(perfumes: PerfumeListItem[]) {
  return SCENT_FAMILIES.map((name) => {
    const notes = FAMILY_NOTES[name] ?? [];
    const colors = notes.map((note) => resolveNote(note)?.color ?? "#D9D4CC");
    const matches = perfumes.filter(
      (perfume) => perfume.status !== "HIDDEN" && perfume.scent_families.includes(name),
    );
    const available = matches.filter((perfume) => perfume.status === "ON_SALE");
    // 실제 누끼 사진을 앞에 두고, 가능한 한 다른 브랜드로 구성한다.
    const ranked = [...available].sort((a, b) =>
      Number(Boolean(blotterPhoto(b))) - Number(Boolean(blotterPhoto(a))) || a.id - b.id,
    );
    const distinct = ranked.filter((p, i) => ranked.findIndex((q) => q.brand_name === p.brand_name) === i);
    const picks = [...new Set([...distinct, ...ranked])].slice(0, 3);
    const featured = ranked.find((p) => blotterPhoto(p)) ?? ranked.find((p) => p.image_url) ?? null;
    return { name, notes, colors, color: colors[0] ?? "#D9D4CC", count: matches.length, picks, featured };
  });
}
