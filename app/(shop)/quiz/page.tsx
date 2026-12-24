import QuizClient from "./QuizClient";
export default function QuizPage() {
  return (
    <div className="mx-auto max-w-2xl px-6 py-12">
      <h1 className="text-2xl font-bold">향수 취향 테스트</h1>
      <p className="mt-3 text-gray-600">나의 취향에 맞는 향수를 찾아보세요.</p>
      <QuizClient />
    </div>
  );
}
