"use client";
// 상세의 가격, 재고, 수량, 구매 버튼. 가격은 고른 수량만큼 곱해 보여 준다
import { useState, useTransition } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { addToCart } from "@/lib/actions/cart";
import Button from "@/components/ui/Button";
import ConfirmModal from "@/components/ui/ComfirmModal";
import styles from "./QuantityPicker.module.css";

const won = (value: number) => value.toLocaleString("ko-KR");

export default function QuantityPicker({
  perfumeId,
  price,
  volume,
  stock,
  disabled,
}: {
  perfumeId: number;
  /** 한 병 가격 */
  price: number;
  /** 한 병 용량 ml */
  volume: number;
  stock: number;
  disabled: boolean;
}) {
  const [qty, setQty] = useState(1);
  const [message, setMessage] = useState<string | null>(null);
  const [added, setAdded] = useState(false);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  // 담기 · 구매하기 공통: 장바구니에 담고, 성공하면 onSuccess 실행
  const run = (onSuccess: () => void) =>
    startTransition(async () => {
      setMessage(null);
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

  const add = () => run(() => setAdded(true));
  // 구매하기: 장바구니에 담은 뒤 바로 주문서로 이동 (주문서는 장바구니 기준으로 주문을 만든다)
  const buy = () => run(() => router.push("/order"));

  return (
    <div className="flex flex-col gap-3">
      <p className={styles.cost} aria-live="polite">
        {won(price * qty)}
        <small>원</small>
        <span>
          {qty > 1 && `한 병 ${won(price)}원 · `}
          10ml당 {won(Math.round((price / volume) * 10))}원
        </span>
      </p>
      <p className="text-sm">{disabled ? "품절" : `재고 ${stock}개`}</p>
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
      {/* 상세의 노트 색 버튼 모양이 창에 번지지 않게 body 에 그린다 */}
      {added &&
        createPortal(
          <div className={styles.added}>
            <ConfirmModal
              title="장바구니에 담았어요"
              closeLabel="계속 둘러보기"
              confirmLabel="장바구니 보기"
              onClose={() => setAdded(false)}
              onConfirm={() => {
                setAdded(false); // 뒤로 돌아왔을 때 창이 다시 뜨지 않게 한다
                router.push("/cart");
              }}
            >
              {qty}병을 담았어요. 장바구니로 이동할까요?
            </ConfirmModal>
          </div>,
          document.body,
        )}
    </div>
  );
}
