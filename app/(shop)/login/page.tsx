// 1.2 로그인
import { login } from "@/lib/actions/auth";
import Link from "next/link";
import { Suspense } from "react";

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
    <div className="flex min-h-[70vh] items-center justify-center px-4 m-10">
      <div className="w-full max-w-sm rounded-2xl border border-stone-200 bg-white p-8 shadow-sm">
        <h1 className="mb-8 text-center text-3xl font-semibold">로그인</h1>
        <form action={login} className="flex flex-col gap-5">
          {next && <input type="hidden" name="next" value={next} />}
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            이메일
            <input
              name="email"
              type="email"
              autoComplete="email"
              required
              className="rounded-lg border border-stone-300 px-4 py-2.5 outline-none focus:border-stone-950"
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            비밀번호
            <input
              name="password"
              type="password"
              autoComplete="current-password"
              required
              className="rounded-lg border border-stone-300 px-4 py-2.5 outline-none focus:border-stone-950"
            />
          </label>
          <button
            type="submit"
            className="rounded-lg bg-stone-950 py-3 font-medium text-white transition hover:bg-stone-800"
          >
            로그인
          </button>
          <Link
            href="/signup"
            className="text-center underline py-3 font-medium transition hover:bg-stone-50"
          >
            아직 회원이 아니세요? 회원가입
          </Link>
          {error && (
            <p role="alert" className="text-center text-sm text-red-600">
              {error}
            </p>
          )}
        </form>
      </div>
    </div>
  );
}
