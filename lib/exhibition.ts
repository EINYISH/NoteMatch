// 브랜드 기획전: 향수가 충분한 브랜드만 골라 소개 글, 대표 향수와 함께 묶는다. DB 조회는 하지 않는다.
import type { ExhibitionPerfume } from "@/lib/types";

/** 향수가 이보다 적은 브랜드는 기획전에 넣지 않는다 */
const MIN_PERFUMES = 3;
/** 브랜드마다 먼저 보여 줄 개수. 나머지는 "모두 보기"로 연다 */
const FEATURED = 3;
/** 브랜드 소개에 적을 향조 개수 */
const FAMILIES = 3;

/**
 * 브랜드 이름별 소개 글과 먼저 보여 줄 향수 번호. 고치려면 여기만 바꾼다.
 * 여기에 없는 브랜드는 소개 글 없이, 최근에 등록한 향수부터 보여 준다
 */
export const BRAND_INTROS: Record<string, { text: string; featured?: number[] }> = {
  "디올": {
    text: "프랑스 패션 하우스예요. 1947년 첫 컬렉션과 함께 첫 향수 미스 디올을 선보였어요.",
    featured: [2, 26, 75],
  },
  "딥티크": {
    text: "1961년 세 친구가 파리 생제르맹 거리에 연 가게에서 시작했어요.",
    featured: [17, 5, 15],
  },
  "르 라보": {
    text: "2006년 뉴욕에서 문을 열었어요. 이름 뒤의 숫자는 향에 들어간 원료의 개수예요.",
  },
  "메종 마르지엘라": {
    text: "파리의 패션 하우스예요. 레플리카 향수에 누구나 떠올릴 만한 순간을 담아요.",
  },
  "바이레도": {
    text: "2006년 스톡홀름에서 시작했어요. 기억과 감정을 향으로 풀어내요.",
    featured: [44, 40, 42],
  },
  "에르메스": {
    text: "1837년 파리의 마구 공방에서 출발한 브랜드예요.",
  },
  "자라": {
    text: "스페인 패션 브랜드예요. 옷과 함께 여러 분위기의 향수를 선보여요.",
    featured: [84, 87, 88],
  },
  "조 말론 런던": {
    text: "런던의 향수 브랜드예요. 코롱을 두 가지 이상 겹쳐 뿌려 나만의 향을 만드는 방식으로 알려져 있어요.",
    featured: [1, 3, 77],
  },
  "춘몽": {
    text: "잘 알려진 향수와 닮은 향을 15ml에 담은 도플 퍼퓸을 선보여요.",
    featured: [97, 110, 112],
  },
  "톰 포드": {
    text: "디자이너 톰 포드의 브랜드예요. 2006년 첫 향수로 블랙 오키드를 선보였어요.",
    featured: [38, 34, 39],
  },
};

/** 많이 나온 향조부터. 개수가 같으면 먼저 나온 것을 앞에 둔다 */
function mainFamilies(perfumes: ExhibitionPerfume[]) {
  const counts = new Map<string, number>();
  for (const family of perfumes.flatMap((p) => p.scent_families)) {
    counts.set(family, (counts.get(family) ?? 0) + 1);
  }
  return [...counts].sort((a, b) => b[1] - a[1]).slice(0, FAMILIES).map(([family]) => family);
}

/** 브랜드를 가나다순으로. 브랜드 안의 순서는 고른 향수가 먼저, 나머지는 받은 순서 그대로다 */
export function brandExhibition(perfumes: ExhibitionPerfume[]) {
  const groups = new Map<number, ExhibitionPerfume[]>();
  for (const perfume of perfumes) {
    const group = groups.get(perfume.brand_id);
    if (group) group.push(perfume);
    else groups.set(perfume.brand_id, [perfume]);
  }

  return [...groups]
    .filter(([, items]) => items.length >= MIN_PERFUMES)
    .map(([id, items]) => {
      const name = items[0].brand_name;
      const intro = BRAND_INTROS[name];
      // 숨기거나 지운 향수는 목록에 없으므로 자연히 빠지고, 다음 향수가 그 자리를 채운다
      const chosen = (intro?.featured ?? []).flatMap((no) => items.find((p) => p.id === no) ?? []);
      const ordered = [...new Set([...chosen, ...items])];
      const prices = items.map((p) => p.price);
      return {
        id,
        name,
        text: intro?.text,
        families: mainFamilies(items),
        minPrice: Math.min(...prices),
        maxPrice: Math.max(...prices),
        featured: ordered.slice(0, FEATURED),
        rest: ordered.slice(FEATURED),
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name, "ko"));
}

export type ExhibitionBrand = ReturnType<typeof brandExhibition>[number];
