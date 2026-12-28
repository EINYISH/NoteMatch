// 일별 주문 수 · 매출 막대 차트. 단위가 달라 한 축에 겹치지 않고 위아래로 나눠 그린다
import type { DailySales } from "@/lib/admin";
import ChartState from "./ChartState";

const compact = new Intl.NumberFormat("ko-KR", {
  notation: "compact",
  maximumSignificantDigits: 3,
});

export default function DailySalesChart({ data }: { data: DailySales[] }) {
  if (data.every((d) => d.orders === 0)) return <ChartState state="empty" />;

  return (
    <div className="flex flex-col gap-6">
      <Columns
        title="주문 수 (건)"
        color="bg-[#cfd9e7]"
        data={data.map((d) => ({ day: d.day, value: d.orders, label: String(d.orders) }))}
      />
      <Columns
        title="매출 (원)"
        color="bg-[#25272c]"
        data={data.map((d) => ({ day: d.day, value: d.sales, label: compact.format(d.sales) }))}
      />
    </div>
  );
}

type Column = { day: string; value: number; label: string };

function Columns({ title, color, data }: { title: string; color: string; data: Column[] }) {
  const max = Math.max(...data.map((d) => d.value), 1);

  return (
    <figure className="flex flex-col gap-2">
      <figcaption className="text-sm text-gray-600">{title}</figcaption>
      <ol className="flex">
        {data.map(({ day, value, label }) => (
          <li key={day} className="flex min-w-0 flex-1 flex-col items-center text-xs">
            {/* 막대 높이는 가장 큰 날을 100% 로 본 비율 */}
            <div className="flex h-[120px] w-full flex-col items-center justify-end border-b border-gray-200 pt-5">
              <div
                style={{ height: `${(value / max) * 100}%` }}
                className={`relative w-8 max-w-[60%] rounded-t ${color}`}
              >
                <span
                  className={`absolute bottom-full left-1/2 -translate-x-1/2 whitespace-nowrap pb-1 ${
                    value > 0 ? "font-bold text-gray-900" : "text-gray-500"
                  }`}
                >
                  {label}
                </span>
              </div>
            </div>
            <time dateTime={day.replaceAll(".", "-")} className="pt-1.5 text-gray-600">
              {day.slice(5)}
            </time>
          </li>
        ))}
      </ol>
    </figure>
  );
}
