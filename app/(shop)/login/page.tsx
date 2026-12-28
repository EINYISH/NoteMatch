// 1.2 로그인
import shop from "@/components/ui/Shop.module.css";
import { login } from "@/lib/actions/auth";
import Link from "next/link";
import { Suspense } from "react";
import styles from "./login.module.css";

type Props = {
  // login 액션이 /login?error=... 로 보내면 여기서 받습니다.
  // next: 로그인하면 돌아갈 화면. 주소 검사는 login 액션이 합니다.
  searchParams: Promise<{ error?: string; next?: string }>;
};

export default function Page({ searchParams }: Props) {
  // cacheComponents: searchParams는 요청마다 달라지므로 Suspense 안에서 읽어야 합니다.
  return (
    <Suspense>
      <LoginContent searchParams={searchParams} />
    </Suspense>
  );
}

async function LoginContent({ searchParams }: Props) {
  const { error, next } = await searchParams;

  return (
    <div className={`${shop.page} ${styles.login}`}>
      <h1 className={shop.title}>로그인</h1>
      <form action={login} className={shop.form}>
        {next && <input type="hidden" name="next" value={next} />}
        <label className={shop.field}>
          이메일
          <input
            name="email"
            type="email"
            autoComplete="email"
            required
          />
        </label>
        <label className={shop.field}>
          비밀번호
          <input
            name="password"
            type="password"
            autoComplete="current-password"
            required
          />
        </label>
        <button type="submit" className={shop.primary}>
          로그인
        </button>
        <Link href="/signup" className={styles.signup}>
          아직 회원이 아니세요? 회원가입
        </Link>
        {error && (
          <p role="alert" className={shop.error}>
            {error}
          </p>
        )}
      </form>
    </div>
  );
}
