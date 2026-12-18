// 상품 카드: 이미지 · 상품명 · 가격 (누르면 상품 상세로 이동)
import Image from "next/image";
import Link from "next/link";
import { PerfumeCardItem } from "@/lib/types";

type PerfumeCardProps = {
  perfume: PerfumeCardItem;
};

export default function PerfumeCard({ perfume }: PerfumeCardProps) {
  const { id, name, price, image_url, status } = perfume;
  const isSoldOut = status === "SOLD_OUT";

  return (
    <Link
      href={`/products/${id}`}
      className="group flex flex-col gap-2.5 text-gray-800"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden border border-gray-300 bg-gray-200">
        {image_url ? (
          <Image
            src={image_url}
            alt={name}
            fill
            sizes="(min-width: 1200px) 384px, 33vw"
            className="object-cover"
          />
        ) : (
          // 이미지가 없을 때: 와이어프레임처럼 X 표시 회색 상자
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            aria-hidden="true"
            className="absolute inset-0 h-full w-full"
          >
            <line
              x1="0"
              y1="0"
              x2="100"
              y2="100"
              stroke="#999"
              vectorEffect="non-scaling-stroke"
            />
            <line
              x1="100"
              y1="0"
              x2="0"
              y2="100"
              stroke="#999"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
        )}
        {isSoldOut && (
          <span className="absolute left-2 top-2 rounded bg-gray-800 px-2 py-1 text-xs font-bold text-white">
            품절
          </span>
        )}
      </div>
      <span className="text-[15px] group-hover:underline">{name}</span>
      <span className="text-[15px] font-bold">
        ₩{price.toLocaleString("ko-KR")}
      </span>
    </Link>
  );
}
