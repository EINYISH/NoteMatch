// 브랜드별 판매 비율: 많이 팔린 순서의 가로 막대. 막대 길이는 전체 판매 수량에 대한 비율
import type { BrandSales } from "@/lib/admin";
import ChartState from "./ChartState";

export default function CategoryChart({ data }: { data: BrandSales[] }) {
  const total = data.reduce((sum, d) => sum + d.count, 0);
  if (total === 0) return <ChartState state="empty" />;

  return (
    <ol className="flex flex-col gap-4 text-sm">
      {data.map(({ name, count }) => {
        const percent = (count / total) * 100;
        return (
          <li key={name} className="flex flex-col gap-1.5">
            <div className="flex justify-between gap-3">
              <span className="min-w-0 break-words">{name}</span>
              <span className="shrink-0 text-gray-600">
                {`${count.toLocaleString("ko-KR")}개 · `}
                <strong className="text-gray-900">{`${Math.round(percent)}%`}</strong>
              </span>
            </div>
            <div className="h-2.5 rounded-full bg-[#f0f1f3]">
              <div style={{ width: `${percent}%` }} className="h-full rounded-full bg-[#25272c]" />
            </div>
          </li>
        );
      })}
    </ol>
  );
}
