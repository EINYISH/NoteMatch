// 8.1 대시보드: 숫자 카드 4개 + 차트 3개
import CategoryChart from "@/components/admin/CategotyChart";
import ChartState from "@/components/admin/ChartState";
import DailySalesChart from "@/components/admin/DailySalesChart";
import FamilyChart from "@/components/admin/FamilyChart";
import StatCard from "@/components/admin/StatCard";
import { getAdminDashboard } from "@/lib/admin";
import { requireAdmin } from "@/lib/auth";
import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";

export const metadata: Metadata = { title: "대시보드" };

const LABELS = ["전체 회원 수", "상품 수", "오늘 주문 수", "매출 합계 (취소 제외)"];

export default function Page() {
  return (
    <>
      <h1 className="text-2xl font-bold">대시보드</h1>
      <Suspense fallback={<Loading />}>
        <Dashboard />
      </Suspense>
    </>
  );
}

async function Dashboard() {
  // 매출과 회원 수를 읽으므로 반드시 조회보다 먼저 확인한다
  await requireAdmin();

  const { totals, daily, brands, families } = await getAdminDashboard();
  const today = daily[daily.length - 1];
  const n = (value: number) => value.toLocaleString("ko-KR");

  const cards = [
    { value: `${n(totals.members)}명`, note: `관리자 ${n(totals.admins)}명 포함` },
    { value: `${n(totals.perfumes)}개`, note: `재고 없음 ${n(totals.no_stock)}개` },
    { value: `${n(today.orders)}건`, note: today.day },
    { value: `₩${n(totals.sales)}`, note: `주문 ${n(totals.orders)}건` },
  ];

  return (
    <Layout
      cards={cards.map((card, i) => (
        <StatCard key={LABELS[i]} label={LABELS[i]} {...card} />
      ))}
      daily={<DailySalesChart data={daily} />}
      families={<FamilyChart data={families} />}
      brands={<CategoryChart data={brands} />}
    />
  );
}

function Loading() {
  return (
    <Layout
      cards={LABELS.map((label) => (
        <StatCard key={label} label={label} />
      ))}
      daily={<ChartState state="loading" />}
      families={<ChartState state="loading" />}
      brands={<ChartState state="loading" />}
    />
  );
}

/** 불러오는 중과 불러온 뒤의 배치가 같아야 화면이 흔들리지 않는다 */
function Layout({
  cards,
  daily,
  families,
  brands,
}: Record<"cards" | "daily" | "families" | "brands", ReactNode>) {
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{cards}</div>
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <section className="flex flex-col gap-4 rounded border border-gray-300 p-5">
          <h2 className="text-lg font-bold">최근 7일 주문 수 · 매출</h2>
          {daily}
          <p className="text-sm text-gray-600">취소한 주문은 빼고 셉니다.</p>
        </section>
        <section className="flex flex-col gap-4 rounded border border-gray-300 p-5">
          <h2 className="text-lg font-bold">카테고리(향조)별 판매 비율</h2>
          {families}
          <p className="text-sm text-gray-600">
            판매 수량 기준. 향조가 여러 개인 향수는 수량을 똑같이 나눠 셉니다.
          </p>
        </section>
        <section className="flex flex-col gap-4 rounded border border-gray-300 p-5 lg:col-span-2">
          <h2 className="text-lg font-bold">브랜드별 판매 비율</h2>
          {brands}
          <p className="text-sm text-gray-600">판매 수량 기준, 상위 5개 브랜드와 기타</p>
        </section>
      </div>
    </>
  );
}
