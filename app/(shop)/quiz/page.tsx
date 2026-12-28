import shop from "@/components/ui/Shop.module.css";
import QuizClient from "./QuizClient";
import styles from "./quiz.module.css";

export default function QuizPage() {
  return (
    <div className={`${shop.page} ${shop.narrow}`}>
      <h1 className={shop.title}>향수 취향 테스트</h1>
      <p className={styles.intro}>나의 취향에 맞는 향수를 찾아보세요.</p>
      <QuizClient />
    </div>
  );
}
