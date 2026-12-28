// 브랜드 메뉴: 이름의 첫 글자(ㄱ, ㄴ, ㄷ …)로 묶는다
import type { BrandItem } from "@/lib/types";

// 유니코드 한글의 첫소리 순서. 된소리는 예사소리와 함께 묶는다 (까르띠에 → ㄱ)
const INITIALS = [..."ㄱㄱㄴㄷㄷㄹㅁㅂㅂㅅㅅㅇㅈㅈㅊㅋㅌㅍㅎ"];
const OTHER = "A–Z·기타";

function initialOf(name: string) {
  const code = name.trim().charCodeAt(0) - 0xac00;
  return code >= 0 && code < 11172 ? INITIALS[Math.floor(code / 588)] : OTHER;
}

export function groupBrands(brands: BrandItem[]) {
  const groups = new Map<string, BrandItem[]>();
  for (const initial of [...INITIALS, OTHER]) groups.set(initial, []);
  for (const brand of brands) groups.get(initialOf(brand.name))!.push(brand);
  return [...groups]
    .filter(([, items]) => items.length > 0)
    .map(([initial, items]) => ({
      initial,
      brands: items.sort((a, b) => a.name.localeCompare(b.name, "ko")),
    }));
}
