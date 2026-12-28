// 관리자 화면 제목줄: 제목 · 오른쪽 버튼 또는 목록으로 돌아가기
import Link from "next/link";
import type { ReactNode } from "react";
import styles from "./Admin.module.css";
import AdminIcon from "./AdminIcon";

type Props = {
  title: string;
  back?: { href: string; label: string };
  /** 제목 오른쪽 버튼 또는 제목 아래 설명 */
  children?: ReactNode;
};

export default function PageHead({ title, back, children }: Props) {
  return (
    <div className={styles.head}>
      <h1>{title}</h1>
      {back && (
        <Link href={back.href} className={styles.back}>
          <AdminIcon name="prev" size={15} />
          {back.label}
        </Link>
      )}
      {children}
    </div>
  );
}
