// 정렬 선택: 바꾸는 즉시 감싸고 있는 폼(NoteFilter)을 제출해서 URL의 sort를 바꾼다
"use client";

const OPTIONS = [
  { value: "latest", label: "최신순" },
  { value: "price_asc", label: "낮은 가격순" },
  { value: "price_desc", label: "높은 가격순" },
  { value: "popular", label: "인기순" },
];

export default function SortSelect({ defaultValue }: { defaultValue: string }) {
  return (
    <label className="flex flex-col gap-2">
      <span className="font-bold text-gray-900">정렬</span>
      <select
        name="sort"
        defaultValue={defaultValue}
        onChange={(e) => e.currentTarget.form?.requestSubmit()}
        className="min-h-11 rounded border border-gray-400 bg-white px-3 text-[15px]"
      >
        {OPTIONS.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}
