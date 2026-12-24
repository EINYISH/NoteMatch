import { Suspense } from "react";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { samples } from "./samples";
import Preview from "./Preview";

export const metadata = { title: "시향지 미리보기", robots: { index: false, follow: false } };

async function Catalog() {
  await connection();
  let items;
  try {
    items = await samples();
  } catch {
    return <p role="alert">상품을 불러오지 못했어요. DB 연결과 누끼 주소 컬럼을 확인해 주세요.</p>;
  }
  return <Preview items={items} />;
}
export default function Page() {
  if (process.env.NODE_ENV !== "development") notFound();
  return (
    <Suspense fallback={<p>시향할 향수를 불러오는 중…</p>}>
      <Catalog />
    </Suspense>
  );
}
