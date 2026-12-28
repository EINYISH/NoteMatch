// 브랜드 기획전: 향수가 3개 이상인 브랜드별로 어떤 향수가 있고 누구에게 어울리는지 소개한다

import ScentLoading from "@/components/ui/ScentLoading";
import catalog from "@/components/perfume/catalog/Catalog.module.css";
import BrandSection from "@/components/perfume/exhibition/BrandSection";
import styles from "@/components/perfume/exhibition/Exhibition.module.css";
import EmptyState from "@/components/ui/EmptyState";
import { brandExhibition } from "@/lib/exhibition";
import { getExhibitionPerfumes } from "@/lib/perfumes";
import { Suspense } from "react";

export default function Page() {
  return (
    <div className={catalog.catalog}>
      <div className={styles.intro}>
        <h1>브랜드 기획전</h1>
        <p>브랜드마다 어떤 향수가 있고, 누구에게 어울리는지 소개해요.</p>
      </div>
      <Suspense fallback={<ScentLoading label="브랜드 기획전을 준비하는 중이에요" />}>
        <Brands />
      </Suspense>
    </div>
  );
}

async function Brands() {
  const brands = brandExhibition(await getExhibitionPerfumes());
  if (brands.length === 0) {
    return (
      <EmptyState
        title="기획전을 준비하고 있어요"
        description="곧 브랜드별 향수를 소개할게요."
        action={{ href: "/products", label: "전체 향수 보기" }}
      />
    );
  }

  return (
    <>
      <nav id="brands" aria-label="브랜드 바로 가기" className={styles.brands}>
        {brands.map(({ id, name, featured, rest }) => (
          <a key={id} href={`#brand-${id}`} className={catalog.pill}>
            {name}
            <span>{featured.length + rest.length}</span>
          </a>
        ))}
      </nav>
      {brands.map((brand) => (
        <BrandSection key={brand.id} brand={brand} />
      ))}
    </>
  );
}
