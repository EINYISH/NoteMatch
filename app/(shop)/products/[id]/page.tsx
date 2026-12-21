// 2.4 상세: 노트 구성, 수량, 장바구니 담기

import PerfumeImage from "@/components/perfume/PerfumeImage";
import NotePyramid from "@/components/perfume/NotePyramid";
import QuantityPicker from "@/components/perfume/QuantityPicker";
import { LinkButton } from "@/components/ui/Button";
import { getPerfumeDetail } from "@/lib/perfumes";
import { notFound } from "next/navigation";
import { Suspense } from "react";

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <div className="mx-auto max-w-[1200px] px-10 py-10">
      <Suspense fallback={<p className="text-gray-600">불러오는 중...</p>}>
        <Detail params={params} />
      </Suspense>
    </div>
  );
}

async function Detail({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id < 1) notFound();
  const perfume = await getPerfumeDetail(id);
  if (!perfume) notFound();

  const soldOut = perfume.status === "SOLD_OUT" || perfume.stock < 1;
  return (
    <div className="flex flex-col gap-12">
      <section className="grid gap-10 md:grid-cols-2">
        <PerfumeImage
          src={perfume.image_url}
          alt={`${perfume.brand_name} ${perfume.name}`}
          sizes="(min-width: 768px) 560px, 100vw"
          soldOut={soldOut}
          eager
          className="aspect-square w-full"
        />
        <div className="flex flex-col gap-4">
          <p className="text-gray-600">{perfume.brand_name}</p>
          <h1 className="text-3xl font-bold">{perfume.name}</h1>
          <p className="text-2xl font-bold">
            ₩{perfume.price.toLocaleString("ko-KR")}
          </p>
          <p className="text-sm text-gray-600">
            {perfume.volume_ml}ml · 10ml당 ₩
            {Math.round(
              (perfume.price / perfume.volume_ml) * 10,
            ).toLocaleString("ko-KR")}
          </p>
          <p className="whitespace-pre-line text-gray-800">
            {perfume.description}
          </p>
          <p className="text-sm">
            {soldOut ? "품절" : `재고 ${perfume.stock}개`}
          </p>
          <QuantityPicker
            perfumeId={perfume.id}
            stock={perfume.stock}
            disabled={soldOut}
          />
        </div>
      </section>
      <NotePyramid
        top={perfume.top_notes}
        middle={perfume.middle_notes}
        base={perfume.base_notes}
      />
      <LinkButton href={`/products/${perfume.id}/dupes`}>듀프 찾기</LinkButton>
    </div>
  );
}
