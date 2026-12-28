"use client";
// 하트 버튼. 누르면 바로 채워지고, 저장에 실패하면 원래대로 돌아간다
import { Suspense, useOptimistic, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { setLike } from "@/lib/actions/likes";
import { useLikes } from "./LikesProvider";
import styles from "./Like.module.css";

type LikeButtonProps = {
  perfumeId: number;
  /** 화면 낭독기가 어느 향수의 하트인지 읽을 이름 */
  name: string;
  /** card: 카드 사진 위의 하트. wide: 상세의 글자 있는 버튼 */
  variant?: "card" | "wide";
};

export default function LikeButton(props: LikeButtonProps) {
  // 좋아요를 읽는 동안에는 누를 수 없는 빈 하트로 자리를 지킨다
  return (
    <Suspense fallback={<Heart {...props} liked={false} disabled />}>
      <Toggle {...props} />
    </Suspense>
  );
}

function Toggle(props: LikeButtonProps) {
  const { perfumeId } = props;
  const likes = useLikes();
  const [liked, showLiked] = useOptimistic(likes?.includes(perfumeId) ?? false);
  const [message, setMessage] = useState<string | null>(null);
  const [, startTransition] = useTransition();
  const router = useRouter();

  function toLogin() {
    const here = window.location.pathname + window.location.search;
    router.push(`/login?next=${encodeURIComponent(here)}`);
  }

  function toggle() {
    if (!likes) return toLogin();
    setMessage(null);
    startTransition(async () => {
      showLiked(!liked);
      const result = await setLike(perfumeId, !liked);
      if (result.ok) return;
      if (result.needsLogin) toLogin();
      else setMessage(result.message);
    });
  }

  return (
    <>
      <Heart {...props} liked={liked} onClick={toggle} />
      {message && (
        <p role="status" className={props.variant === "wide" ? styles.wideMessage : styles.message}>
          {message}
        </p>
      )}
    </>
  );
}

function Heart({ name, variant = "card", liked, disabled, onClick }: LikeButtonProps & {
  liked: boolean;
  disabled?: boolean;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      className={styles[variant]}
      aria-label={`${name} 좋아요`}
      aria-pressed={liked}
      disabled={disabled}
      onClick={onClick}
    >
      <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor"
        strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 20.4 4.3 12.9a5 5 0 0 1 7.1-7.1l.6.6.6-.6a5 5 0 0 1 7.1 7.1Z" />
      </svg>
      {variant === "wide" && "좋아요"}
    </button>
  );
}
