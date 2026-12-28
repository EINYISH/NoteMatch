// 좋아요: 하트를 누른 향수를 모아 본다. 헤더의 하트로 들어온다. 하트를 다시 누르면 목록에서 빠진다
import { Suspense } from "react";
import catalog from "@/components/perfume/catalog/Catalog.module.css";
import CatalogGrid from "@/components/perfume/catalog/CatalogGrid";
import EmptyState from "@/components/ui/EmptyState";
import ScentLoading from "@/components/ui/ScentLoading";
import { getLikedPerfumes } from "@/lib/likes";

async function LikedPerfumes() {
  const perfumes = await getLikedPerfumes();

  return (
    <>
      <div className={catalog.head}>
        <div className={catalog.headline}>
          <h1>좋아요</h1>
          <span>{perfumes.length}</span>
        </div>
      </div>
      {perfumes.length > 0 ? (
        <CatalogGrid perfumes={perfumes} />
      ) : (
        <EmptyState
          title="아직 좋아요한 향수가 없어요"
          description="마음에 드는 향수의 하트를 누르면 여기에 모여요."
          action={{ href: "/products", label: "전체 향수 보기" }}
        />
      )}
    </>
  );
}

export default function LikesPage() {
  return (
    <div className={catalog.catalog}>
      <Suspense fallback={<ScentLoading label="좋아요한 향수를 모으는 중이에요" />}>
        <LikedPerfumes />
      </Suspense>
    </div>
  );
}
