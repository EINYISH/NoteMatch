// 9.2 상품 등록
import ProductForm from "@/components/admin/ProductFrom";
import { getProductFormOptions } from "@/lib/admin-products";
import { requireAdmin } from "@/lib/auth";
import { IMAGE_HOSTS } from "@/lib/image-hosts";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

export const metadata: Metadata = { title: "상품 등록" };

export default function Page() {
  return (
    <div className="flex flex-col gap-6">
      <Link
        href="/admin/products"
        className="inline-flex min-h-11 items-center self-start underline underline-offset-4"
      >
        [뒤로] 상품 목록
      </Link>
      <h1 className="text-2xl font-bold">상품 등록</h1>
      <Suspense fallback={<p role="status">입력 화면을 불러오는 중입니다.</p>}>
        <NewProduct />
      </Suspense>
    </div>
  );
}

async function NewProduct() {
  await requireAdmin();
  return <ProductForm options={await getProductFormOptions()} imageHosts={IMAGE_HOSTS} />;
}
