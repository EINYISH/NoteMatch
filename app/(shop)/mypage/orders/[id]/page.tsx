<<<<<<< HEAD
export default async function OrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <main>
      <h2 className="mb-4 text-2xl font-bold">주문 상세</h2>

      <p>주문번호 {id} · 결제완료 </p>

      <section className="mt-4 space-y-3 rounded-lg border p-4">
        <h3 className="font-bold">주문 상품</h3>
        <p>상품명 : 향수</p>
        <p>수량 : 1</p>
        <p>결제 금액 : 120,000원</p>
        <p>배송지 : 서울특별시</p>
        <p>연락처 : 010-1234-5678</p>
      </section>
    </main>
=======
// 5.5 주문 상세

export default function Page() {
  return (
    <div className="mx-auto max-w-[1200px] px-10 py-10">
      <h1 className="text-2xl font-bold">5.5 주문 상세</h1>
      <p className="mt-2 text-gray-600">아직 만들지 않은 화면이에요.</p>
    </div>
>>>>>>> 34a0ca5abe57a009a4d8cd29d8235664d63f242f
  );
}
