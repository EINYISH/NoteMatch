import { blotterPhoto } from "@/components/perfume/blotter/photo";
import { resolveNote } from "@/lib/notes";
import { SCENT_FAMILIES } from "@/lib/validators";
import type { Perfume, PerfumeListItem } from "@/lib/types";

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

/** 향조의 대표색(첫 번째 대표 노트의 색). 메인의 색상 칩과 관리자 판매 비율 차트가 함께 쓴다 */
export const familyColor = (name: string) => resolveNote(FAMILY_NOTES[name]?.[0] ?? "")?.color;

// 이름이 가장 긴 프레시·머스크를 맨 뒤에 두어 메인 화면의 색상 칩 간격을 고르게 한다.
const LAST_FAMILY = "프레시·머스크";
const HOME_ORDER = [...SCENT_FAMILIES.filter((name) => name !== LAST_FAMILY), LAST_FAMILY];

export function homeFamilies(perfumes: (PerfumeListItem & Pick<Perfume, "is_recommended">)[]) {
  return HOME_ORDER.map((name) => {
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
    // 관리자가 추천으로 고른 향수를 먼저 보여 주고, 남는 자리를 채운다.
    const recommended = ranked.filter((p) => p.is_recommended);
    const ordered = [...new Set([...recommended, ...ranked])];
    const distinct = ordered.filter((p, i) => ordered.findIndex((q) => q.brand_name === p.brand_name) === i);
    const picks = [...new Set([...recommended, ...distinct, ...ordered])].slice(0, 3);
    const featured = ranked.find((p) => blotterPhoto(p)) ?? ranked.find((p) => p.image_url) ?? null;
    return { name, notes, colors, color: familyColor(name) ?? "#D9D4CC", count: matches.length, picks, featured };
  });
}
