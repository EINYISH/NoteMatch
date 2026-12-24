import type { Perfume } from "@/lib/types";

// 누끼가 따로 없는 상품 중 원본 자체가 투명한 것으로 확인한 13개만 사용한다.
const transparentOriginals = new Set([1, 3, 4, 6, 7, 8, 10, 11, 12, 14, 16, 18, 21]);

export function blotterPhoto(
  perfume: Pick<Perfume, "id" | "image_url" | "cutout_image_url">,
): string | null {
  return (
    perfume.cutout_image_url?.trim() ||
    (transparentOriginals.has(Number(perfume.id)) ? perfume.image_url : null)
  );
}
