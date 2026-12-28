// 차트 자리에 대신 보여 주는 상자: 불러오는 중 · 데이터 없음
const MESSAGE = {
  loading: "차트를 불러오는 중입니다",
  empty: "표시할 데이터가 없습니다",
};

// 불러오는 중에 놓는 막대의 높이. 실제 값이 아니라 모양만 보여 준다
const BARS = [45, 70, 55, 90, 65, 80, 50];

export default function ChartState({ state }: { state: keyof typeof MESSAGE }) {
  if (state === "loading") {
    return (
      <div role="status" className="flex h-[220px] flex-col gap-4">
        <span className="text-sm text-gray-600">{MESSAGE.loading}</span>
        <div
          aria-hidden="true"
          className="flex flex-1 animate-pulse items-end border-b border-gray-200 motion-reduce:animate-none"
        >
          {BARS.map((height, i) => (
            <div key={i} className="flex h-full flex-1 items-end justify-center">
              <span style={{ height: `${height}%` }} className="w-8 max-w-[60%] rounded-t bg-[#eceef0]" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <p
      role="status"
      className="flex h-[220px] items-center justify-center rounded-[10px] bg-[#f8f9fa] px-4 text-center text-[15px] text-gray-600"
    >
      {MESSAGE[state]}
    </p>
  );
}
