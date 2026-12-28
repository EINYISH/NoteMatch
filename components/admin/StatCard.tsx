// 대시보드 숫자 카드: 이름 · 값 · 보조 설명. value 가 없으면 불러오는 중 모습
import styles from "./Admin.module.css";
import AdminIcon, { type AdminIconName } from "./AdminIcon";

type StatCardProps = {
  label: string;
  icon: AdminIconName;
  value?: string;
  /** 값 아래 보조 설명 (예: "관리자 4명 포함") */
  note?: string;
};

export default function StatCard({ label, icon, value, note }: StatCardProps) {
  return (
    <div className={`${styles.panel} ${styles.metric}`}>
      <span className={styles.metricName}>
        {label}
        <AdminIcon name={icon} size={20} />
      </span>
      {value === undefined ? (
        <span aria-hidden="true" className={`${styles.metricWait} ${styles.wait}`} />
      ) : (
        <strong>{value}</strong>
      )}
      <small>{note}</small>
    </div>
  );
}
