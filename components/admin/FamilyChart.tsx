// 카테고리(향조)별 판매 비율: 도넛 차트와 색 이름표. 조각에 마우스를 올리면 비율을 보여 준다
import type { FamilySales } from "@/lib/admin";
import { familyColor } from "@/lib/home-families";
import { SCENT_FAMILIES } from "@/lib/validators";
import ChartState from "./ChartState";

// 향조 색은 메인 페이지의 향 고르기와 같다. 메인에 없는 이름(미분류)만 회색으로 그린다
const OTHER = "#8a8a8a";

const colorOf = (name: string) => familyColor(name) ?? OTHER;
/** 목록에 없는 이름(미분류)은 맨 뒤로 */
const orderOf = (name: string) => (SCENT_FAMILIES.indexOf(name) + SCENT_FAMILIES.length + 1) % (SCENT_FAMILIES.length + 1);

export default function FamilyChart({ data }: { data: FamilySales[] }) {
  const total = data.reduce((sum, d) => sum + d.count, 0);
  if (total === 0) return <ChartState state="empty" />;

  const parts = data.map(({ name, count }) => ({ name, percent: (count / total) * 100 }));
  const ordered = [...parts].sort((a, b) => orderOf(a.name) - orderOf(b.name));
  const slices = ordered.map((part, i) => ({
    ...part,
    start: ordered.slice(0, i).reduce((sum, { percent }) => sum + percent, 0),
  }));
  const label = (percent: number) => `${Math.round(percent)}%`;

  return (
    <div className="flex flex-wrap items-center justify-center gap-6">
      {/* 둘레를 100으로 두어 비율을 그대로 선 길이로 쓴다. 이름과 값은 옆 목록에 있다 */}
      <svg viewBox="0 0 42 42" className="size-[180px] shrink-0 -rotate-90" aria-hidden="true">
        {slices.map(({ name, percent, start }) => (
          <circle
            key={name}
            cx="21"
            cy="21"
            r="15.9155"
            fill="none"
            stroke={colorOf(name)}
            strokeWidth="7"
            // 조각 사이에 흰 틈을 둔다. 한 조각뿐이면 틈이 없다
            strokeDasharray={`${slices.length > 1 ? Math.max(percent - 0.8, 0.2) : 100} 100`}
            strokeDashoffset={-start}
          >
            <title>{`${name} ${label(percent)}`}</title>
          </circle>
        ))}
      </svg>
      <ul className="flex min-w-[150px] flex-1 flex-col gap-2 text-sm">
        {parts.map(({ name, percent }) => (
          <li key={name} className="flex items-center gap-2">
            <span aria-hidden="true" className="size-3 shrink-0 rounded-sm shadow-[inset_0_0_0_1px_#00000014]" style={{ background: colorOf(name) }} />
            <span className="min-w-0 flex-1 break-words">{name}</span>
            <strong>{label(percent)}</strong>
          </li>
        ))}
      </ul>
    </div>
  );
}
