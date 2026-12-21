"use client";

import { useRef, useState, useTransition } from "react";
import CartItem from "./CartItem";
import CartSummary from "./CartSummary";
import Button, { LinkButton } from "@/components/ui/Button";
import {
  addToCart,
  clearCart,
  removeItem,
  updateQuantity,
  type CartResult,
} from "@/lib/actions/cart";
import type { CartLine } from "@/lib/types";

export default function Cart({ rows }: { rows: CartLine[] }) {
  const [error, setError] = useState("");
  const [removed, setRemoved] = useState<CartLine | null>(null);
  const [pending, startTransition] = useTransition();
  const busy = useRef(false);

  function run(action: () => Promise<CartResult>, onSuccess?: () => void) {
    // disabled가 화면에 반영되기 전 연속 클릭도 한 요청만 전송한다.
    if (busy.current || pending) return;
    busy.current = true;
    setError("");
    startTransition(async () => {
      try {
        const result = await action();
        if (result.ok) onSuccess?.();
        else setError(result.message);
      } catch {
        setError("처리 결과를 확인하지 못했습니다. 새로고침해 주세요.");
      } finally {
        busy.current = false;
      }
    });
  }

  function clear() {
    if (busy.current || pending) return;
    if (!window.confirm("장바구니의 모든 향수를 삭제할까요?")) return;
    run(clearCart, () => setRemoved(null));
  }

  return (
    <div aria-busy={pending}>
      {rows.length > 0 && (
        <div className="mb-4 flex items-center justify-between">
          <span>총 {rows.length}개 상품</span>
          <Button disabled={pending} onClick={clear}>전체 비우기</Button>
        </div>
      )}
      {removed && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded bg-gray-100 p-3 text-gray-800">
          <span role="status">삭제한 상품 · {removed.name}</span>
          {removed.status === "ON_SALE" && (
            <Button
              disabled={pending}
              onClick={() => run(
                () => addToCart(removed.perfume_id, removed.quantity),
                () => setRemoved(null),
              )}
            >
              {removed.quantity}병 다시 담기
            </Button>
          )}
        </div>
      )}
      {error && <p role="alert" className="mb-4 text-red-600">{error}</p>}
      {pending && <p role="status">장바구니를 변경하고 있습니다.</p>}
      {rows.length === 0 ? (
        <div className="space-y-5 border-y border-gray-200 py-16 text-center">
          <p>장바구니에 담긴 향수가 없습니다.</p>
          <LinkButton href="/products">향수 둘러보기</LinkButton>
        </div>
      ) : (
        <div className="grid items-start gap-8 lg:grid-cols-[1fr_320px]">
          <ul className="min-w-0 divide-y divide-gray-200 border-y border-gray-200">
            {rows.map((row) => (
              <CartItem
                key={row.id}
                row={row}
                pending={pending}
                onQuantity={(target) => run(() => updateQuantity(row.id, target, row.quantity))}
                onRemove={() => run(() => removeItem(row.id), () => setRemoved(row))}
              />
            ))}
          </ul>
          <CartSummary rows={rows} pending={pending} />
        </div>
      )}
    </div>
  );
}
