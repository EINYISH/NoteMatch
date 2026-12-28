// 메인의 노트 고르기: 노트마다 보여 줄 향수와 개수를 고른다. DB 조회는 하지 않는다.
import { blotterPhoto } from "@/components/perfume/blotter/photo";
import { resolveNote } from "@/lib/notes";
import type { PerfumeListItem } from "@/lib/types";

/** 메인에서 고를 수 있는 노트. image 는 public/blotters 의 물든 시향지 사진이다 */
const HOME_NOTES = [
  { name: "프리지아", image: "/blotters/freesia.webp" },
  { name: "오렌지", image: "/blotters/orange.webp" },
  { name: "로즈", image: "/blotters/rose.webp" },
  { name: "라벤더", image: "/blotters/lavender.webp" },
  { name: "무화과", image: "/blotters/fig.webp" },
  { name: "베르가못", image: "/blotters/bergamot.webp" },
  { name: "바닐라", image: "/blotters/vanilla.webp" },
  { name: "샌달우드", image: "/blotters/sandalwood.webp" },
  { name: "시더우드", image: "/blotters/cedarwood.webp" },
  { name: "커피", image: "/blotters/coffee.webp" },
] as const;

const PICKS = 3;

/**
 * 그 노트가 얼마나 두드러지는지. 노트가 적은 단계에 있을수록 크고, 카드에 보이는 단계별 첫 노트면 더 크다.
 * "다마스크 로즈"는 로즈로 보고 "로즈마리"는 보지 않는다
 */
function prominence(perfume: PerfumeListItem, note: string) {
  const stages = [perfume.top_notes, perfume.middle_notes, perfume.base_notes];
  return Math.max(
    ...stages.map((stage) => {
      const at = stage.findIndex((n) => n.split(" ").includes(note));
      return at < 0 ? 0 : 1 / stage.length + (at === 0 ? 1 : 0);
    }),
  );
}

/** 노트가 두드러지는 순으로 세 개. 브랜드가 겹치지 않는 향수를 먼저 고른다 */
function pick(perfumes: PerfumeListItem[], note: string) {
  const ranked = perfumes
    .map((perfume) => ({ perfume, score: prominence(perfume, note) }))
    .filter(({ perfume, score }) => score > 0 && perfume.status === "ON_SALE" && blotterPhoto(perfume))
    .sort((a, b) => b.score - a.score || a.perfume.id - b.perfume.id)
    .map(({ perfume }) => perfume);
  const firstOfBrand = ranked.filter(
    (perfume, i) => ranked.findIndex((p) => p.brand_name === perfume.brand_name) === i,
  );
  return [...new Set([...firstOfBrand, ...ranked])].slice(0, PICKS);
}

/** "모두 보기"가 여는 검색 화면(/search?q=노트)과 같은 조건으로 센다 */
function countSearch(perfumes: PerfumeListItem[], keyword: string) {
  return perfumes.filter((p) =>
    [p.name, p.brand_name, ...p.top_notes, ...p.middle_notes, ...p.base_notes].some((text) =>
      text.includes(keyword),
    ),
  ).length;
}

/** 보여 줄 향수가 없는 노트는 뺀다 */
export function homeNotes(perfumes: PerfumeListItem[]) {
  return HOME_NOTES.map(({ name, image }) => ({
    name,
    image,
    color: resolveNote(name)?.color ?? "#d9d4cc",
    count: countSearch(perfumes, name),
    picks: pick(perfumes, name),
  })).filter(({ picks }) => picks.length > 0);
}
