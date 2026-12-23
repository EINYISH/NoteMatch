"use client";
import type { Profile } from "@/lib/types";
import Link from "next/link";
import { useState } from "react";

export default function MyInfoClient({
  profile,
}: {
  profile: Pick<Profile, "email" | "name" | "phone" | "address">;
}) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <main>
      <h2 className="mb-6 text-2xl font-bold">회원정보</h2>

      <section className="rounded-lg border border-gray-300 bg-white p-5 text-black">
        <dl className="grid grid-cols-[1fr_2fr] gap-y-3">
          <dt>이메일</dt>
          <dd>{profile.email}</dd>

          <dt>이름</dt>
          <dd>{profile.name ?? "미등록"}</dd>

          <dt>연락처</dt>
          <dd>{profile.phone ?? "미등록"}</dd>

          <dt>주소</dt>
          <dd>{profile.address ?? "미등록"}</dd>
        </dl>
      </section>

      <div className="mt-4 flex gap-3">
        <Link
          href="/mypage/edit"
          className="rounded-lg bg-gray-700 px-4 py-2 text-white hover:bg-gray-600"
        >
          정보 수정
        </Link>
        <Link
          href="/mypage/orders"
          className="rounded-lg border border-gray-300 px-4 py-2 hover:bg-gray-100"
        >
          주문내역
        </Link>

        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="rounded-lg border border-gray-300 px-4 py-2 hover:bg-gray-100"
        >
          회원 탈퇴
        </button>
      </div>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="withdraw-title"
            className="w-full max-w-sm rounded-xl bg-white p-6 text-gray-900"
          >
            <h3 id="withdraw-title" className="mb-3 text-xl font-bold">
              회원 탈퇴
            </h3>

            <p>탈퇴하면 계정 정보를 이용할 수 없어요. 탈퇴할까요?</p>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="rounded-lg border px-4 py-2"
              >
                취소
              </button>

              <button
                type="button"
                disabled
                className="rounded-lg bg-gray-400 px-4 py-2 text-white"
              >
                탈퇴하기
              </button>
            </div>

            <p className="mt-3 text-sm text-gray-600">
              실제 탈퇴 기능은 DB 연결 후 활성화됩니다.
            </p>
          </div>
        </div>
      )}
    </main>
  );
}
