"use client";
import ConfirmModal from "@/components/ui/ComfirmModal";
import shop from "@/components/ui/Shop.module.css";
import { withdrawProfile } from "@/lib/actions/member";
import type { Profile } from "@/lib/types";
import Link from "next/link";
import { useState, useTransition } from "react";
import styles from "../mypage.module.css";

export default function MyInfoClient({
  profile,
}: {
  profile: Pick<Profile, "email" | "name" | "phone" | "address">;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  // 성공하면 서버가 로그인 화면으로 이동시킨다. 돌아온 값이 있으면 실패한 것이다
  const withdraw = () =>
    startTransition(async () => {
      setError(undefined);
      const result = await withdrawProfile();
      if (result) setError(result.message);
    });

  return (
    <section>
      <h2 className={`${shop.subtitle} ${styles.heading}`}>회원정보</h2>

      <div className={shop.panel}>
        <dl className={shop.details}>
          <dt>이메일</dt>
          <dd>{profile.email}</dd>

          <dt>이름</dt>
          <dd>{profile.name ?? "미등록"}</dd>

          <dt>연락처</dt>
          <dd>{profile.phone ?? "미등록"}</dd>

          <dt>주소</dt>
          <dd>{profile.address ?? "미등록"}</dd>
        </dl>
      </div>

      <div className={styles.actions}>
        <Link
          href="/mypage/edit"
          className={shop.primary}
        >
          정보 수정
        </Link>
        <Link
          href="/mypage/orders"
          className={shop.button}
        >
          주문내역
        </Link>

        <button
          type="button"
          onClick={() => {
            setError(undefined);
            setIsOpen(true);
          }}
          className={shop.button}
        >
          회원 탈퇴
        </button>
      </div>

      {isOpen && (
        <ConfirmModal
          title="회원 탈퇴"
          confirmLabel="탈퇴하기"
          onConfirm={withdraw}
          onClose={() => setIsOpen(false)}
          pending={pending}
          error={error}
        >
          탈퇴하면 바로 로그아웃되고, 이 계정으로 다시 로그인할 수 없어요. 탈퇴할까요?
        </ConfirmModal>
      )}
    </section>
  );
}
