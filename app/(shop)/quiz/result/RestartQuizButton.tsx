"use client";

import shop from "@/components/ui/Shop.module.css";

export default function RestartQuizButton() {
  return (
    <button
      type="button"
      onClick={() => window.location.assign("/quiz")}
      className={shop.button}
    >
      다시 테스트하기
    </button>
  );
}
