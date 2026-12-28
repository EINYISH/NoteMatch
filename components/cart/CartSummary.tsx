import Button, { LinkButton } from "@/components/ui/Button";
import shop from "@/components/ui/Shop.module.css";
import { canOrder, totals } from "@/lib/cart-totals";
import type { CartLine } from "@/lib/types";
import styles from "./Cart.module.css";

export default function CartSummary({ rows, pending }: { rows: CartLine[]; pending: boolean }) {
  const { subtotal, shipping, total } = totals(rows);
  const valid = canOrder(rows);

  return (
    <aside className={`${shop.panel} ${styles.summary}`}>
      <h2 className={shop.subtitle}>결제 예정 금액</h2>
      <dl className={styles.amounts} aria-live="polite">
        <div>
          <dt>상품 합계</dt><dd>{subtotal.toLocaleString("ko-KR")}원</dd>
        </div>
        <div>
          <dt>배송비</dt><dd>{shipping.toLocaleString("ko-KR")}원</dd>
        </div>
        <div className={styles.total}>
          <dt>총액</dt><dd>{total.toLocaleString("ko-KR")}원</dd>
        </div>
      </dl>
      <p className={shop.guide}>상품 합계 20만 원 이상 무료 배송</p>
      {!valid && <p className={shop.error}>상품의 판매 상태, 중복, 수량과 재고를 확인해 주세요.</p>}
      {valid && !pending ? (
        <LinkButton href="/order" fullWidth className={shop.primary}>주문하기</LinkButton>
      ) : (
        <Button disabled fullWidth className={shop.primary}>주문하기</Button>
      )}
    </aside>
  );
}
