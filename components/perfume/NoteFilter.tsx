// 노트 필터: 탑 · 미들 · 베이스 노트를 여러 개 골라 향수 목록을 거름 (+ 정렬)
// GET 폼이라 선택값이 URL 쿼리(?top=A&top=B&sort=...)로 들어가고, 다시 제출하면 page는 1로 돌아간다
import Form from "next/form";
import Button, { LinkButton } from "@/components/ui/Button";
import SortSelect from "./SortSelect";

type Layer = "top" | "middle" | "base";

const LAYERS: { key: Layer; label: string }[] = [
  { key: "top", label: "탑 노트" },
  { key: "middle", label: "미들 노트" },
  { key: "base", label: "베이스 노트" },
];

type NoteFilterProps = {
  /** 레이어별로 고를 수 있는 노트 목록 (getNoteOptions 결과) */
  notes: Record<Layer, string[]>;
  /** 지금 URL에서 선택된 값 */
  selected: Record<Layer, string[]> & { sort: string };
  /** 검색 화면에서만: 필터를 적용·초기화해도 유지할 검색어 */
  keyword?: string;
};

export default function NoteFilter({
  notes,
  selected,
  keyword,
}: NoteFilterProps) {
  const isSearch = keyword !== undefined;
  const action = isSearch ? "/search" : "/products";
  const resetHref = keyword
    ? `${action}?${new URLSearchParams({ q: keyword })}`
    : action;

  return (
    <Form
      action={action}
      aria-label="노트 필터"
      className="flex w-full shrink-0 flex-col gap-6 md:w-60"
    >
      {keyword && <input type="hidden" name="q" value={keyword} />}
      <SortSelect defaultValue={selected.sort} />

      {LAYERS.map(({ key, label }) => (
        <fieldset key={key} className="flex flex-col gap-2">
          <legend className="mb-2 font-bold text-gray-900">
            {label}
            {selected[key].length > 0 && (
              <span className="ml-1 text-sm font-normal text-gray-600">
                ({selected[key].length})
              </span>
            )}
          </legend>

          {notes[key].length === 0 ? (
            <p className="text-sm text-gray-500">등록된 노트가 없어요.</p>
          ) : (
            <div className="flex max-h-48 flex-col gap-1.5 overflow-y-auto">
              {notes[key].map((note) => (
                <label
                  key={note}
                  className="flex cursor-pointer items-center gap-2 text-sm text-gray-800"
                >
                  <input
                    type="checkbox"
                    name={key}
                    value={note}
                    defaultChecked={selected[key].includes(note)}
                    className="h-4 w-4 accent-gray-700"
                  />
                  {note}
                </label>
              ))}
            </div>
          )}
        </fieldset>
      ))}

      <div className="flex gap-2">
        <Button type="submit" variant="primary" fullWidth>
          필터 적용
        </Button>
        <LinkButton href={resetHref}>초기화</LinkButton>
      </div>
    </Form>
  );
}
