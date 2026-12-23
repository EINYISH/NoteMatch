// 차트 자리에 대신 보여 주는 상자: 불러오는 중 · 데이터 없음
const MESSAGE = {
  loading: "차트를 불러오는 중입니다",
  empty: "표시할 데이터가 없습니다",
};

export default function ChartState({ state }: { state: keyof typeof MESSAGE }) {
  return (
    <p
      role="status"
      className="flex h-[220px] items-center justify-center rounded border border-dashed border-gray-400 px-4 text-center text-[15px] text-gray-600"
    >
      {MESSAGE[state]}
    </p>
  );
}
