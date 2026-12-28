// 마이페이지 내 취향: 가입할 때 고른 취향을 고치고, 그 취향에 맞는 향수를 본다
import CatalogGrid from "@/components/perfume/catalog/CatalogGrid";
import ScentLoading from "@/components/ui/ScentLoading";
import shop from "@/components/ui/Shop.module.css";
import { requireUser } from "@/lib/auth";
import { getTasteRecommendations } from "@/lib/quiz";
import { hasTaste, readTaste } from "@/lib/taste";
import { Suspense } from "react";
import styles from "../mypage.module.css";
import TasteForm from "./TasteForm";

async function TasteContent() {
  const user = await requireUser();
  const taste = readTaste(user.user_metadata.taste);
  const picked = hasTaste(taste);
  const perfumes = picked ? await getTasteRecommendations(taste) : [];

  return (
    <>
      <section>
        <h2 className={`${shop.subtitle} ${styles.heading}`}>내 취향</h2>
        <TasteForm taste={taste} />
      </section>

      <section className={styles.section}>
        <h2 className={`${shop.subtitle} ${styles.heading}`}>취향에 맞는 향수</h2>
        {perfumes.length > 0 ? (
          <CatalogGrid perfumes={perfumes} />
        ) : (
          <p className={shop.guide}>
            {picked
              ? "고른 취향에 맞는 판매 중인 향수가 없어요. 향이나 가격대를 넓혀 보세요."
              : "취향을 저장하면 어울리는 향수를 골라 드려요."}
          </p>
        )}
      </section>
    </>
  );
}

export default function TastePage() {
  return (
    <Suspense fallback={<ScentLoading label="취향에 맞는 향을 고르는 중이에요" />}>
      <TasteContent />
    </Suspense>
  );
}
