// 상품 목록의 [삭제]: 확인창을 띄우고, 확인하면 상품을 완전히 지운다
"use client";

import { useState, useTransition } from "react";
import styles from "@/components/admin/Admin.module.css";
import ConfirmModal from "@/components/ui/ComfirmModal";
import { deletePerfume } from "@/lib/actions/admin";

export default function DeletePerfumeButton({ id, name }: { id: number; name: string }) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  const confirm = () =>
    startTransition(async () => {
      try {
        const result = await deletePerfume(id);
        if (result.ok) setOpen(false);
        else setError(result.message);
      } catch {
        setError("삭제됐는지 확인하지 못했습니다. 새로고침해서 확인해 주세요.");
      }
    });

  return (
    <>
      <button
        type="button"
        aria-label={`${name} 삭제`}
        onClick={() => {
          setError(undefined);
          setOpen(true);
        }}
        className={`${styles.action} ${styles.danger}`}
      >
        삭제
      </button>
      {open && (
        <ConfirmModal
          title="상품 삭제"
          confirmLabel="삭제하기"
          onConfirm={confirm}
          onClose={() => setOpen(false)}
          pending={pending}
          error={error}
        >
          ‘{name}’을(를) 완전히 삭제할까요? 회원들의 장바구니에서도 빠지고, 되돌릴 수 없어요.
        </ConfirmModal>
      )}
    </>
  );
}
