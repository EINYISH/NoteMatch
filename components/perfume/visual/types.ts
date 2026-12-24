export const stages = ["top", "middle", "base"] as const;
export type NoteStage = (typeof stages)[number];

export type VisualProps = {
  src: string | null;
  alt: string;
  families: string[];
  top: string[];
  middle: string[];
  base: string[];
  /** 외부 노트 버튼의 선택 또는 미리보기 상태 */
  activeNote?: NoteStage | null;
  className?: string;
  sizes?: string;
};
