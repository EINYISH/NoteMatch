"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { addToCart } from "@/lib/actions/cart";
import Button from "@/components/ui/Button";

export default function QuantityPicker({
  perfumeId,
  stock,
  disabled,
}: {
  perfumeId: number;
  stock: number;
  disabled: boolean;
}) {
  const [qty, setQty] = useState(1);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  // 담기 · 구매하기 공통: 장바구니에 담고, 성공하면 onSuccess 실행
  const run = (onSuccess: () => void) =>
    startTransition(async () => {
      const result = await addToCart(perfumeId, qty);
      if (result.ok) {
        onSuccess();
        return;
      }
      if (result.message === "로그인이 필요합니다.") {
        router.push(`/login?next=/products/${perfumeId}`);
        return;
      }
      setMessage(result.message);
    });

  const add = () => run(() => setMessage("장바구니에 담았어요."));
  // 구매하기: 장바구니에 담은 뒤 바로 주문서로 이동 (주문서는 장바구니 기준으로 주문을 만든다)
  const buy = () => run(() => router.push("/order"));

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <Button
          onClick={() => setQty((q) => Math.max(1, q - 1))}
          disabled={disabled || qty <= 1}
        >
          −
        </Button>
        <span className="w-10 text-center" aria-live="polite">
          {qty}
        </span>
        <Button
          onClick={() => setQty((q) => Math.min(stock, q + 1))}
          disabled={disabled || qty >= stock}
        >
          +
        </Button>
      </div>
      <div className="flex gap-2">
        <Button
          size="lg"
          fullWidth
          onClick={add}
          disabled={disabled || pending}
        >
          {disabled ? "품절" : "장바구니 담기"}
        </Button>
        <Button
          variant="primary"
          data-primary
          size="lg"
          fullWidth
          onClick={buy}
          disabled={disabled || pending}
        >
          {disabled ? "품절" : pending ? "처리 중..." : "구매하기"}
        </Button>
      </div>
      {message && (
        <p role="status" className="text-sm text-gray-700">
          {message}
        </p>
      )}
    </div>
  );
}
