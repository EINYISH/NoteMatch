// 주문 상세의 상태 변경: 하나를 고르고 [상태 저장]. 취소는 되돌릴 수 없어 한 번 더 묻는다
"use client";

import { useState, useTransition } from "react";
import Button from "@/components/ui/Button";
import ConfirmModal from "@/components/ui/ComfirmModal";
import { updateOrderStatus } from "@/lib/actions/admin";
import type { OrderStatus } from "@/lib/types";

type Props = {
  id: number;
  status: OrderStatus;
  labels: Record<OrderStatus, string>;
};

export default function OrderStatusForm({ id, status, labels }: Props) {
  const [selected, setSelected] = useState(status);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string>();
  const [saved, setSaved] = useState(false);
  const [pending, startTransition] = useTransition();

  if (status === "CANCELLED") {
    return <p role="status">취소된 주문입니다. 상태를 바꿀 수 없습니다.</p>;
  }

  const save = () =>
    startTransition(async () => {
      setError(undefined);
      try {
        const result = await updateOrderStatus(id, selected);
        if (result.ok) {
          setConfirming(false);
          setSaved(true);
        } else setError(result.message);
      } catch {
        setError("저장 여부를 새로고침으로 확인해 주세요.");
      }
    });

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        setError(undefined);
        if (selected === "CANCELLED") setConfirming(true);
        else save();
      }}
      className="flex flex-col items-start gap-4"
    >
      <fieldset disabled={pending} className="flex flex-wrap gap-x-6">
        <legend className="sr-only">주문 상태</legend>
        {(Object.keys(labels) as OrderStatus[]).map((value) => (
          <label key={value} className="inline-flex min-h-11 cursor-pointer items-center gap-2">
            <input
              type="radio"
              name="status"
              value={value}
              checked={selected === value}
              onChange={() => {
                setSelected(value);
                setSaved(false);
              }}
              className="size-4 accent-gray-700"
            />
            {labels[value]}
          </label>
        ))}
      </fieldset>

      <Button type="submit" variant="primary" disabled={pending || selected === status}>
        {pending ? "저장 중..." : "상태 저장"}
      </Button>
      <p role="status" className="text-sm text-gray-600 empty:hidden">
        {saved && selected === status ? "저장했습니다." : ""}
      </p>
      {error && !confirming && (
        <p role="alert" className="text-[13px]">
          [!] {error}
        </p>
      )}

      {confirming && (
        <ConfirmModal
          title="주문 취소"
          confirmLabel="주문 취소하기"
          closeLabel="닫기"
          onConfirm={save}
          onClose={() => setConfirming(false)}
          pending={pending}
          error={error}
        >
          이 주문을 취소할까요? 주문 수량만큼 재고가 다시 늘어나고, 취소한 주문은 다른 상태로
          되돌릴 수 없어요.
        </ConfirmModal>
      )}
    </form>
  );
}
