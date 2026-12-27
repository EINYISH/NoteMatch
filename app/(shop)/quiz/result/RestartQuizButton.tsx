"use client";

export default function RestartQuizButton() {
  return (
    <button
      type="button"
      onClick={() => window.location.assign("/quiz")}
      className="mt-10 rounded-lg border px-5 py-2 hover:bg-gray-100"
    >
      다시 테스트하기
    </button>
  );
}
