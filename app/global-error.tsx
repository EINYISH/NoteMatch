
"use client";

export default function GlobalError({
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  return (
    // global-error 는 루트 레이아웃을 대신하므로 html · body 를 직접 둔다
    <html lang="ko">
      <body>
        <h1>문제가 생겼습니다</h1>
        <p>잠시 후 다시 시도해 주세요.</p>
        <button type="button" onClick={() => retry()}>
          다시 시도
        </button>
      </body>
    </html>
  );
}
