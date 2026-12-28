// 7.3 접근 차단: 관리자가 아닌 회원이 /admin 에 들어오면 보여 준다
import type { Metadata } from "next";
import styles from "@/components/admin/Admin.module.css";
import { LinkButton } from "@/components/ui/Button";

export const metadata: Metadata = { title: "접근 권한 없음" };

export default function Page() {
  return (
    <main className={styles.denied}>
      <div className={styles.panel}>
        <span className={styles.code}>403</span>
        <h1>접근 권한이 없습니다</h1>
        <p>관리자만 볼 수 있는 페이지입니다.</p>
        <LinkButton href="/" variant="primary" fullWidth>
          사용자 메인으로
        </LinkButton>
      </div>
    </main>
  );
}
