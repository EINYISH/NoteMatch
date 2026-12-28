import Image from "next/image";
import Button from "@/components/ui/Button";
import shop from "@/components/ui/Shop.module.css";
import type { CartLine } from "@/lib/types";
import styles from "./Cart.module.css";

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
    <li className={styles.item}>
      <div className={styles.photo}>
        {row.image_url && (
          <Image src={row.image_url} alt="" fill sizes="132px" />
        )}
      </div>
      <div className={styles.info}>
        <p className={styles.brand}>{row.brand_name} · {row.volume_ml}ml</p>
        <div className={styles.nameRow}>
          <h2>{name}</h2>
          <button
            type="button"
            className={styles.remove}
            aria-label={`${name} 삭제`}
            disabled={pending}
            onClick={onRemove}
          >
            삭제
          </button>
        </div>
        {row.description && <p className={`line-clamp-2 ${styles.desc}`}>{row.description}</p>}
        <p className={styles.unit}>한 병 {price.toLocaleString("ko-KR")}원</p>
        {unavailable ? (
          <p className={shop.error}>{status === "HIDDEN" ? "판매 중지" : "품절"}</p>
        ) : overStock && (
          <p className={shop.error}>재고가 {stock}병 남았습니다. 수량을 줄여 주세요.</p>
        )}
        <div className={styles.bottom}>
          <div className={styles.quantity}>
            <Button
              className={`${shop.button} ${styles.step}`}
              aria-label={`${name} 수량 줄이기`}
              disabled={pending || unavailable || quantity <= 1}
              onClick={() => onQuantity(Math.min(stock, quantity - 1))}
            >
              {overStock && !unavailable ? `${stock}병으로 조정` : "−"}
            </Button>
            <span>{quantity}병</span>
            <Button
              className={`${shop.button} ${styles.step}`}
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
