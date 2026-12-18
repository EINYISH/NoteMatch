// 향수 카드 여러개를 격자로 나열하고, 카드가 없으면 빈 상태화면 표시
import PerfumeCard from "./PerfumeCard";
import EmptyState from "../ui/EmptyState";
import type { PerfumeCardItem } from "@/lib/types";

type PerfumeGridProps = {
  perfumes: PerfumeCardItem[];
};

export default function PerfumeGrid({ perfumes }: PerfumeGridProps) {
  if (perfumes.length === 0) {
    return (
      <EmptyState
        title="아직 등록된 향수가 없습니다."
        description="곧 새로운 향수가 들어올 예정입니다."
        action={{ href: "/products", label: "향수 목록 보기" }}
      />
    );
  }

  return (
    <ul className="grid grid-cols-2 gap-6 md:grid-cols-4">
      {perfumes.map((perfume) => (
        <li key={perfume.id}>
          <PerfumeCard perfume={perfume} />
        </li>
      ))}
    </ul>
  );
}
