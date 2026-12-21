import Button, { LinkButton } from "@/components/ui/Button";
import { canOrder, totals } from "@/lib/cart-totals";
import type { CartLine } from "@/lib/types";

export default function CartSummary({ rows, pending }: { rows: CartLine[]; pending: boolean }) {
  const { subtotal, shipping, total } = totals(rows);
  const valid = canOrder(rows);

  return (
    <aside className="space-y-4 rounded border border-gray-300 p-5 lg:sticky lg:top-24">
      <h2 className="text-lg font-bold">결제 예정 금액</h2>
      <dl className="space-y-3" aria-live="polite">
        <div className="flex justify-between">
          <dt>상품 합계</dt><dd>{subtotal.toLocaleString("ko-KR")}원</dd>
        </div>
        <div className="flex justify-between">
          <dt>배송비</dt><dd>{shipping.toLocaleString("ko-KR")}원</dd>
        </div>
        <div className="flex justify-between border-t pt-3 font-bold">
          <dt>총액</dt><dd>{total.toLocaleString("ko-KR")}원</dd>
        </div>
      </dl>
      <p className="text-sm">상품 합계 20만 원 이상 무료 배송</p>
      {!valid && <p className="text-sm text-red-600">상품의 판매 상태, 중복, 수량과 재고를 확인해 주세요.</p>}
      {valid && !pending ? (
        <LinkButton href="/order" fullWidth variant="primary">주문하기</LinkButton>
      ) : (
        <Button disabled fullWidth variant="primary">주문하기</Button>
      )}
    </aside>
  );
}
