// 빈 상태 화면: 검색 결과 없음, 장바구니 비어 있음, 주문 내역 없음 등
import type { ReactNode } from "react";
import { LinkButton } from "./Button";

type EmptyStateProps = {
  title: string;
  description?: string;
  /** 아이콘 자리 글자 (예: "[검색]") */
  icon?: string;
  /** 이동 버튼 */
  action?: { href: string; label: string };
  /** 버튼 대신 직접 넣을 내용 */
  children?: ReactNode;
};

export default function EmptyState({
  title,
  description,
  icon,
  action,
  children,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center gap-3.5 rounded border border-gray-300 px-6 py-16 text-center">
      {icon && <span className="text-[15px] text-gray-600">{icon}</span>}
      <h2 className="text-lg font-bold text-gray-900">{title}</h2>
      {description && <p className="text-[15px] text-gray-600">{description}</p>}
      {action && <LinkButton href={action.href}>{action.label}</LinkButton>}
      {children}
    </div>
  );
}
