// 주문, 상품, 회원 상태 이름표. 색만으로 구분하지 않도록 항상 글자를 함께 쓴다
import type { OrderStatus, PerfumeStatus } from "@/lib/types";
import styles from "./Admin.module.css";

const TONE: Record<OrderStatus | PerfumeStatus, string | undefined> = {
  PAID: "green",
  SHIPPING: "blue",
  DELIVERED: undefined,
  CANCELLED: "red",
  ON_SALE: "green",
  SOLD_OUT: "amber",
  HIDDEN: undefined,
};

export default function StatusPill({
  status,
  children,
}: {
  status?: OrderStatus | PerfumeStatus;
  children: string;
}) {
  return (
    <span className={styles.pill} data-tone={status && TONE[status]}>
      {children}
    </span>
  );
}
