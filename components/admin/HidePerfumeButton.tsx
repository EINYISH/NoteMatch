// 상품 목록의 [숨김]: 확인창을 띄우고, 확인하면 상품을 숨긴다
"use client";

import { useState, useTransition } from "react";
import ConfirmModal from "@/components/ui/ComfirmModal";
import { hidePerfume } from "@/lib/actions/admin";

export default function HidePerfumeButton({ id, name }: { id: number; name: string }) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  const confirm = () =>
    startTransition(async () => {
      try {
        const result = await hidePerfume(id);
        if (result.ok) setOpen(false);
        else setError(result.message);
      } catch {
        setError("숨기지 못했습니다. 연결 상태를 확인해 주세요.");
      }
    });

  return (
    <>
      <button
        type="button"
        aria-label={`${name} 숨김`}
        onClick={() => {
          setError(undefined);
          setOpen(true);
        }}
        className="inline-flex min-h-11 cursor-pointer items-center px-2 underline underline-offset-4"
      >
        숨김
      </button>
      {open && (
        <ConfirmModal
          title="상품 숨김"
          confirmLabel="숨기기"
          onConfirm={confirm}
          onClose={() => setOpen(false)}
          pending={pending}
          error={error}
        >
          ‘{name}’을(를) 숨길까요? 쇼핑몰에는 보이지 않고, 지난 주문 내역은 그대로 남아요.
        </ConfirmModal>
      )}
    </>
  );
}
