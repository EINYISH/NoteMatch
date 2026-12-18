
import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-[1200px] px-10 py-20 text-center">
      <p className="text-5xl font-bold text-gray-500">404</p>
      <h1 className="mt-4 text-2xl font-bold">페이지를 찾을 수 없습니다</h1>
      <p className="mt-3 text-gray-600">주소를 다시 확인해 주세요.</p>
      <Link
        href="/"
        className="mt-6 inline-flex min-h-11 items-center rounded bg-gray-800 px-4 text-white"
      >
        메인으로
      </Link>
    </div>
  );
}
