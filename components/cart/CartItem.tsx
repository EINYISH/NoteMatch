import Image from "next/image";
import Button from "@/components/ui/Button";
import type { CartLine } from "@/lib/types";

type Props = {
  row: CartLine;
  pending: boolean;
  onQuantity: (target: number) => void;
  onRemove: () => void;
};

export default function CartItem({ row, pending, onQuantity, onRemove }: Props) {
  const { name, quantity, stock, status, price } = row;
  const unavailable = status !== "ON_SALE" || stock < 1;
  const overStock = quantity > stock;

  return (
    <li className="flex gap-4 py-5">
      <div className="relative h-28 w-20 shrink-0 rounded bg-gray-100 sm:w-28">
        {row.image_url && (
          <Image src={row.image_url} alt="" fill sizes="112px" className="object-contain" />
        )}
      </div>
      <div className="min-w-0 flex-1 space-y-2">
        <p className="text-sm text-gray-500">{row.brand_name} · {row.volume_ml}ml</p>
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-semibold">{name}</h2>
          <button
            type="button"
            className="shrink-0 px-2 py-1 text-sm underline disabled:opacity-50"
            aria-label={`${name} 삭제`}
            disabled={pending}
            onClick={onRemove}
          >
            삭제
          </button>
        </div>
        {row.description && <p className="line-clamp-2 text-sm">{row.description}</p>}
        <p className="text-sm">한 병 {price.toLocaleString("ko-KR")}원</p>
        {unavailable ? (
          <p className="text-sm text-red-600">{status === "HIDDEN" ? "판매 중지" : "품절"}</p>
        ) : overStock && (
          <p className="text-sm text-red-600">재고가 {stock}병 남았습니다. 수량을 줄여 주세요.</p>
        )}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Button
              aria-label={`${name} 수량 줄이기`}
              disabled={pending || unavailable || quantity <= 1}
              onClick={() => onQuantity(Math.min(stock, quantity - 1))}
            >
              {overStock && !unavailable ? `${stock}병으로 조정` : "−"}
            </Button>
            <span>{quantity}병</span>
            <Button
              aria-label={`${name} 수량 늘리기`}
              disabled={pending || unavailable || quantity >= stock}
              onClick={() => onQuantity(quantity + 1)}
            >
              +
            </Button>
          </div>
          <strong>{(price * quantity).toLocaleString("ko-KR")}원</strong>
        </div>
      </div>
    </li>
  );
}
