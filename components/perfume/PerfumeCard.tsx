// 향수 카드: 이미지 · 브랜드명 · 향수명 · 가격 (누르면 향수 상세로 이동)
import Link from "next/link";
import { PerfumeCardItem } from "@/lib/types";
import PerfumeImage from "./PerfumeImage";

type PerfumeCardProps = {
  perfume: PerfumeCardItem;
};

export default function PerfumeCard({ perfume }: PerfumeCardProps) {
  const { id, name, price, image_url, brand_name, status } = perfume;

  return (
    <Link
      href={`/products/${id}`}
      className="group flex flex-col gap-2.5 text-gray-800"
    >
      <PerfumeImage
        src={image_url}
        alt={`${brand_name} ${name}`}
        sizes="(min-width: 1200px) 384px, 33vw"
        soldOut={status === "SOLD_OUT"}
        className="aspect-[4/3] w-full"
      />
      <div className="flex flex-col gap-0.5">
        <span className="text-sm">{brand_name}</span>
        <span>{name}</span>
      </div>
      <span className="text-[15px] font-bold">
        ₩{price.toLocaleString("ko-KR")}
      </span>
    </Link>
  );
}
