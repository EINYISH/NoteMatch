// 노트 입력칸: 쉼표로 나눠 적고, 적는 동안 이미 쓰고 있는 노트를 추천한다
"use client";

import { useRef, useState } from "react";
import Input from "@/components/ui/Input";
import { splitNotes } from "@/lib/validators";

type Props = {
  name: string;
  label: string;
  defaultNotes: string[];
  /** 다른 상품에서 이미 쓰고 있는 노트 */
  known: string[];
  error?: string;
};

const SUGGESTION_MAX = 8;

export default function NoteInput({ name, label, defaultNotes, known, error }: Props) {
  const [text, setText] = useState(defaultNotes.join(", "));
  const [suggesting, setSuggesting] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // 마지막 쉼표 뒤가 지금 적고 있는 노트다
  const start = text.lastIndexOf(",") + 1;
  const typing = text.slice(start).trim();
  const picked = splitNotes(text);
  const suggestions =
    suggesting && typing
      ? known
          .filter((note) => note.includes(typing) && !picked.includes(note))
          .slice(0, SUGGESTION_MAX)
      : [];
  const unknown = picked.filter(
    (note) => !known.includes(note) && !(suggestions.length > 0 && note === typing),
  );

  const pick = (note: string) => {
    setText(`${text.slice(0, start)}${start ? " " : ""}${note}, `);
    setSuggesting(false);
    inputRef.current?.focus();
  };

  return (
    <div className="flex flex-col gap-2">
      <Input
        ref={inputRef}
        name={name}
        label={label}
        value={text}
        onChange={(event) => {
          setText(event.target.value);
          setSuggesting(true);
        }}
        placeholder="예: 베르가못, 핑크 페퍼"
        autoComplete="off"
        error={error}
        hint={
          unknown.length > 0
            ? `처음 쓰는 노트예요. 오타가 아닌지 확인해 주세요: ${unknown.join(", ")}`
            : undefined
        }
      />
      {suggestions.length > 0 && (
        <div role="group" aria-label={`${label} 추천`} className="flex flex-wrap gap-1.5">
          {suggestions.map((note) => (
            <button
              key={note}
              type="button"
              onClick={() => pick(note)}
              className="min-h-9 cursor-pointer rounded border border-gray-300 bg-gray-100 px-3 text-sm hover:bg-gray-200"
            >
              {note}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
