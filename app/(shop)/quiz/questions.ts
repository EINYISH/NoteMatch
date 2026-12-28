import { PRICE_RANGES } from "@/lib/taste";

export const questions = [
  {
    id: "scent",
    title: "어떤 향을 좋아하시나요?",
    options: [
      "플로럴",
      "우디",
      "시트러스",
      "그린",
      "프루티",
      "구르망",
      "프레시·머스크",
    ],
  },
  {
    id: "season",
    title: "어느 계절에 사용하고 싶나요?",
    options: ["봄", "여름", "가을", "겨울"],
  },
  {
    id: "longevity",
    title: "어떤 지속력을 선호하시나요?",
    options: ["짧게", "적당하게", "오래"],
  },
  {
    id: "price",
    title: "희망하는 가격대는 얼마인가요?",
    options: PRICE_RANGES,
  },
];
