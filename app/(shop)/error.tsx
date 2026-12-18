
"use client";

export default function ShopError({
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  return (
    <div className="mx-auto max-w-[1200px] px-10 py-20 text-center">
      <h1 className="text-2xl font-bold">문제가 생겼습니다</h1>
      <p className="mt-3 text-gray-600">잠시 후 다시 시도해 주세요.</p>
      <button
        type="button"
        onClick={() => retry()}
        className="mt-6 inline-flex min-h-11 items-center rounded border border-gray-400 px-4"
      >
        다시 시도
      </button>
    </div>
  );
}
