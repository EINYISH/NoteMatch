// 확인창: 되돌리기 어려운 작업 전에 한 번 더 묻는다. 필요할 때만 렌더링하면 바로 열린다.
"use client";

import { useId, useLayoutEffect, useRef, type ReactNode } from "react";
import Button from "./Button";

type ConfirmModalProps = {
  title: string;
  /** 안내 문구 */
  children: ReactNode;
  confirmLabel: string;
  /** 창을 닫는 버튼 글자 */
  closeLabel?: string;
  onConfirm: () => void;
  onClose: () => void;
  /** 처리 중에는 버튼과 Esc 를 막는다 */
  pending?: boolean;
  error?: string;
};

export default function ConfirmModal({
  title,
  children,
  confirmLabel,
  closeLabel = "취소",
  onConfirm,
  onClose,
  pending = false,
  error,
}: ConfirmModalProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();

  // showModal() 이 뒤 화면 조작 막기, 초점 가두기, 닫은 뒤 초점 되돌리기를 맡는다
  // useEffect 는 창이 화면에서 사라진 뒤에 정리되어 초점을 되돌리지 못한다
  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-body`}
      onCancel={(event) => {
        event.preventDefault();
        if (!pending) onClose();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-[420px] rounded border border-gray-400 bg-white p-6 whitespace-normal text-gray-800 backdrop:bg-black/40"
    >
      <h2 id={`${id}-title`} className="text-lg font-bold text-gray-900">
        {title}
      </h2>
      <div id={`${id}-body`} className="mt-3 text-[15px] leading-relaxed">
        {children}
      </div>
      {error && (
        <p role="alert" className="mt-3 text-[13px]">
          [!] {error}
        </p>
      )}
      <div className="mt-6 flex justify-end gap-2">
        <Button onClick={onClose} disabled={pending}>
          {closeLabel}
        </Button>
        <Button variant="primary" onClick={onConfirm} disabled={pending}>
          {pending ? "처리 중..." : confirmLabel}
        </Button>
      </div>
    </dialog>
  );
}
