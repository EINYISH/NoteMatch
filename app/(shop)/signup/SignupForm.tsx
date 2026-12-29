"use client";

import TasteFields from "@/components/taste/TasteFields";
import shop from "@/components/ui/Shop.module.css";
import { checkEmail, signup, type SignupState } from "@/lib/actions/auth";
import { EMPTY_TASTE } from "@/lib/taste";
import Link from "next/link";
import { useActionState, useRef, useState, useTransition } from "react";
import styles from "./signup.module.css";

const initial: SignupState = { error: "", email: "", nickname: "", taste: EMPTY_TASTE };

export default function SignupForm() {
  // 가입에 실패하면 비밀번호를 뺀 나머지 입력값을 돌려받아 그대로 채운다
  const [state, action, pending] = useActionState(signup, initial);
  const emailRef = useRef<HTMLInputElement>(null);
  const [emailCheck, setEmailCheck] = useState<{ ok: boolean; message: string } | null>(null);
  const [checking, startCheck] = useTransition();

  const check = () => {
    const input = emailRef.current;
    // 비었거나 이메일 모양이 아니면 브라우저 안내를 보여준다
    if (!input?.reportValidity()) return;
    const email = input.value;
    startCheck(async () => {
      const result = await checkEmail(email);
      // 확인하는 동안 이메일을 고쳤으면 지난 결과는 버린다
      if (emailRef.current?.value === email) setEmailCheck(result);
    });
  };

  return (
    <form action={action} className={shop.form}>
      {/* auth.users로 가는 값 */}
      <div className={shop.field}>
        <label htmlFor="email">이메일</label>
        <div className={styles.email}>
          <input
            ref={emailRef}
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            defaultValue={state.email}
            onChange={() => setEmailCheck(null)}
            aria-describedby="email-check"
          />
          <button type="button" onClick={check} disabled={checking} className={shop.button}>
            {checking ? "확인 중" : "중복 확인"}
          </button>
        </div>
        <p id="email-check" role="status" className={emailCheck?.ok ? styles.ok : styles.taken}>
          {emailCheck?.message}
        </p>
      </div>
      <label className={shop.field}>
        비밀번호
        <input
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={6}
          placeholder="6자 이상"
          required
        />
      </label>
      <label className={shop.field}>
        비밀번호 확인
        <input
          name="passwordConfirm"
          type="password"
          autoComplete="new-password"
          minLength={6}
          required
        />
      </label>
      {/* public.profiles로 가는 값 (트리거가 복사) */}
      <label className={shop.field}>
        닉네임
        <input name="nickname" type="text" maxLength={20} required defaultValue={state.nickname} />
      </label>

      <section aria-labelledby="taste-title" className={styles.taste}>
        <div>
          <h2 id="taste-title">
            향 취향 <span>선택</span>
          </h2>
          <p className={shop.guide}>
            알려 주시면 마이페이지에서 어울리는 향수를 골라 드려요. 나중에 바꿀 수 있어요.
          </p>
        </div>
        <TasteFields taste={state.taste} />
      </section>

      {state.error && (
        <p role="alert" className={shop.error}>
          {state.error}
        </p>
      )}
      <button type="submit" disabled={pending} className={shop.primary}>
        {pending ? "가입하는 중" : "가입하기"}
      </button>
      <Link href="/login" className={styles.login}>
        이미 계정이 있으세요? 로그인
      </Link>
    </form>
  );
}
