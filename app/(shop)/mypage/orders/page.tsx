import Link from "next/link";
export default function orderPage() {
  return (
    <main>
      <h2 className="mb-6 text-2xl font-bold">주문 내역</h2>

      <div className="overflow-x-auto">
        <table className="w-full whitespace-nowrap text-left text-sm">
          <thead className="bg-gray-100 text-gray-900">
            <tr>
              <th className="p-3">주문번호</th>
              <th className="p-3">주문일</th>
              <th className="p-3">상품</th>
              <th className="p-3">금액</th>
              <th className="p-3">상태</th>
              <th className="p-3">상세</th>
            </tr>
          </thead>

          <tbody>
            <tr className="border-b">
              <td className="p-3">0000-0001</td>
              <td className="p-3">2026-12-21</td>
              <td className="p-3">향수</td>
              <td className="p-3">120,000원</td>
              <td className="p-3">결제완료</td>
              <td className="p-3">
                <Link
                  href="/mypage/orders/0000-0001"
                  className="rounded-lg bg-gray-900 px-3 py-02 text-white"
                >
                  상세보기
                </Link>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </main>
  );
}
