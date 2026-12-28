// 6.1 공통 푸터: 서비스 이름 · 한 줄 소개 · 저작권
import { cacheLife } from "next/cache";
import styles from "./Footer.module.css";

/** 현재 시각(new Date)은 요청마다 달라질 수 있는 값이라, 캐시해서 미리 그려 둔다 */
async function CurrentYear() {
  "use cache";
  cacheLife("days");
  return new Date().getFullYear();
}

export default function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={styles.bar}>
        <p className={styles.name}>NoteMatch</p>
        <p>향수 노트 매칭 &amp; 듀프 찾기 쇼핑몰</p>
        <p className={styles.copyright}>&copy; <CurrentYear /> NoteMatch. All rights reserved.</p>
      </div>
    </footer>
  );
}
