import { signup } from "@/lib/actions/auth";
import Link from "next/link";
import { Suspense } from "react";

type Props = {
  // actions.ts가 /signup?error=... 또는 /signup?message=... 로 보내면 여기서 받습니다.
  searchParams: Promise<{ error?: string; message?: string }>;
};

export default function SignupPage({ searchParams }: Props) {
  // cacheComponents: searchParams는 요청마다 달라지므로 Suspense 안에서 읽어야 합니다.
  return (
    <Suspense>
      <SignupContent searchParams={searchParams} />
    </Suspense>
  );
}

async function SignupContent({ searchParams }: Props) {
  const { error, message } = await searchParams;

  // 가입 요청이 끝났으면 메일 확인 안내만 보여줍니다.
  if (message) {
    return (
      <main className="flex min-h-screen items-center justify-center p-4">
        <div className="flex max-w-sm flex-col gap-3 text-center">
          <p>{message}</p>
          <Link href="/login" className="underline">
            로그인 페이지로
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <form action={signup} className="flex w-full max-w-sm flex-col gap-3">
        <h1 className="text-xl font-medium">회원가입</h1>

        {/* auth.users로 가는 값 */}
        <label htmlFor="email">이메일</label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          className="rounded border p-2"
        />

        <label htmlFor="password">비밀번호</label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={6}
          required
          className="rounded border p-2"
        />

        <label htmlFor="passwordConfirm">비밀번호 확인</label>
        <input
          id="passwordConfirm"
          name="passwordConfirm"
          type="password"
          autoComplete="new-password"
          minLength={6}
          required
          className="rounded border p-2"
        />

        {/* public.profiles로 가는 값 (트리거가 복사) */}
        <label htmlFor="nickname">닉네임</label>
        <input
          id="nickname"
          name="nickname"
          type="text"
          maxLength={20}
          required
          className="rounded border p-2"
        />

        {error && (
          <p role="alert" className="text-sm text-red-600">
            {error}
          </p>
        )}

        <button type="submit" className="rounded bg-black p-2 text-white">
          가입하기
        </button>
        <p className="text-sm">
          이미 계정이 있나요?{" "}
          <Link href="/login" className="underline">
            로그인
          </Link>
        </p>
      </form>
    </main>
  );
}
