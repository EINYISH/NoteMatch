// 노트 피라미드: 탑 → 미들 → 베이스 순으로 노트를 단계별 표시
// 노트를 누르면 목록 페이지에서 그 노트로 필터링된 결과로 이동
import Link from "next/link";

type NotePyramidProps = {
  top: string[];
  middle: string[];
  base: string[];
};

const LAYERS = [
  { key: "top", label: "탑 노트", hint: "처음 뿌렸을 때 느껴지는 향" },
  { key: "middle", label: "미들 노트", hint: "향의 중심이 되는 향" },
  { key: "base", label: "베이스 노트", hint: "오래 남는 잔향" },
] as const;

export default function NotePyramid({ top, middle, base }: NotePyramidProps) {
  const notes = { top, middle, base };

  return (
    <section
      aria-labelledby="note-pyramid-title"
      className="flex flex-col gap-4"
    >
      <h2 id="note-pyramid-title" className="text-xl font-bold text-gray-900">
        노트 구성
      </h2>

      <ol className="flex flex-col border-y border-gray-300">
        {LAYERS.map(({ key, label, hint }) => (
          <li
            key={key}
            className="flex flex-col gap-3 border-b border-gray-200 py-5 last:border-b-0 md:flex-row md:items-start md:gap-8"
          >
            <div className="flex shrink-0 flex-col gap-0.5 md:w-44">
              <span className="font-bold text-gray-900">{label}</span>
              <span className="text-sm text-gray-600">{hint}</span>
            </div>

            {notes[key].length === 0 ? (
              <p className="text-sm text-gray-500">등록된 노트가 없어요.</p>
            ) : (
              <ul className="flex flex-wrap gap-2">
                {notes[key].map((note) => (
                  <li key={note}>
                    <Link
                      href={`/products?${key}=${encodeURIComponent(note)}`}
                      className="inline-flex min-h-9 items-center rounded-full border border-gray-400 px-3.5 text-sm text-gray-800 hover:bg-gray-100"
                    >
                      {note}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}
