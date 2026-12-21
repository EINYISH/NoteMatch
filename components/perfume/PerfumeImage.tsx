// 향수 이미지: 사진이 있으면 사진, 없으면 와이어프레임처럼 X 표시 회색 상자 + 품절 뱃지
// 비율·크기는 쓰는 쪽에서 className으로 정한다 (카드: aspect-[4/3], 상세: aspect-square 등)
import Image from "next/image";

type PerfumeImageProps = {
  src: string | null;
  alt: string;
  sizes: string;
  soldOut?: boolean;
  eager?: boolean;
  className?: string;
};

export default function PerfumeImage({
  src,
  alt,
  sizes,
  soldOut = false,
  eager = false,
  className = "",
}: PerfumeImageProps) {
  return (
    <div
      className={`relative overflow-hidden border border-gray-300 bg-gray-200 ${className}`}
    >
      {src ? (
        <Image
          src={src}
          alt={alt}
          fill
          sizes={sizes}
          loading={eager ? "eager" : "lazy"}
          fetchPriority={eager ? "high" : "auto"}
          className="object-cover"
        />
      ) : (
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
      {soldOut && (
        <span className="absolute left-2 top-2 rounded bg-gray-800 px-2 py-1 text-xs font-bold text-white">
          품절
        </span>
      )}
    </div>
  );
}
