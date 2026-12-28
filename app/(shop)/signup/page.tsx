// 1.1 회원가입
import shop from "@/components/ui/Shop.module.css";
import Link from "next/link";
import { Suspense } from "react";
import SignupForm from "./SignupForm";
import styles from "./signup.module.css";

type Props = {
  // signup 액션이 /signup?message=... 로 보내면 여기서 받습니다.
  searchParams: Promise<{ message?: string }>;
};

export default function SignupPage({ searchParams }: Props) {
  // cacheComponents: searchParams는 요청마다 달라지므로 Suspense 안에서 읽어야 합니다.
  return (
    <div className={`${shop.page} ${styles.signup}`}>
      <h1 className={shop.title}>회원가입</h1>
      <Suspense>
        <SignupContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function SignupContent({ searchParams }: Props) {
  const { message } = await searchParams;
  if (!message) return <SignupForm />;

  // 가입 요청이 끝났으면 메일 확인 안내만 보여줍니다.
  return (
    <div className={styles.done}>
      <p>{message}</p>
      <Link href="/login" className={shop.primary}>
        로그인 페이지로
      </Link>
    </div>
  );
}
