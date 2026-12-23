// 대시보드 숫자 카드: 이름 · 값 · 보조 설명. value 가 없으면 불러오는 중 모습
type StatCardProps = {
  label: string;
  value?: string;
  /** 값 아래 보조 설명 (예: "관리자 4명 포함") */
  note?: string;
};

export default function StatCard({ label, value, note }: StatCardProps) {
  return (
    <div className="flex flex-col gap-2 rounded border border-gray-300 p-5">
      <span className="text-sm text-gray-600">{label}</span>
      {value === undefined ? (
        <span aria-hidden="true" className="h-8 w-3/5 rounded bg-gray-200" />
      ) : (
        <strong className="text-[26px] leading-8">{value}</strong>
      )}
      {note && <span className="text-sm text-gray-600">{note}</span>}
    </div>
  );
}
