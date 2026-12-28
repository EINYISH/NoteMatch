// 9.2 상품 등록
import PageHead from "@/components/admin/PageHead";
import { FormSkeleton } from "@/components/admin/AdminSkeleton";
import ProductForm from "@/components/admin/ProductFrom";
import { getProductFormOptions } from "@/lib/admin-products";
import { requireAdmin } from "@/lib/auth";
import { IMAGE_HOSTS } from "@/lib/image-hosts";
import type { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = { title: "상품 등록" };

export default function Page() {
  return (
    <>
      <PageHead title="상품 등록" back={{ href: "/admin/products", label: "상품 목록" }} />
      <Suspense fallback={<FormSkeleton label="입력 화면을 불러오는 중입니다." />}>
        <NewProduct />
      </Suspense>
    </>
  );
}

async function NewProduct() {
  await requireAdmin();
  return <ProductForm options={await getProductFormOptions()} imageHosts={IMAGE_HOSTS} />;
}
