// 9.3 상품 수정
import admin from "@/components/admin/Admin.module.css";
import PageHead from "@/components/admin/PageHead";
import { FormSkeleton } from "@/components/admin/AdminSkeleton";
import ProductForm from "@/components/admin/ProductFrom";
import { getEditablePerfume, getProductFormOptions } from "@/lib/admin-products";
import { requireAdmin } from "@/lib/auth";
import { IMAGE_HOSTS } from "@/lib/image-hosts";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

export const metadata: Metadata = { title: "상품 수정" };

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string | string[] }>;
};

export default function Page(props: Props) {
  return (
    <>
      <PageHead title="상품 수정" back={{ href: "/admin/products", label: "상품 목록" }} />
      <Suspense fallback={<FormSkeleton label="상품을 불러오는 중입니다." />}>
        <EditProduct {...props} />
      </Suspense>
    </>
  );
}

async function EditProduct({ params, searchParams }: Props) {
  await requireAdmin();

  const id = Number((await params).id);
  const saved = String((await searchParams).saved ?? "");
  const perfume = await getEditablePerfume(id);
  if (!perfume) notFound();
  const options = await getProductFormOptions(id);

  return (
    <>
      {perfume.status !== "HIDDEN" && (
        <Link href={`/products/${id}`} className={`${admin.link} self-start`}>
          쇼핑몰에서 보기
        </Link>
      )}
      <ProductForm
        // 저장했거나 상품이 바뀌었으면 예전 입력값을 버리고 새 값으로 다시 만든다
        key={saved + JSON.stringify(perfume)}
        perfume={perfume}
        options={options}
        imageHosts={IMAGE_HOSTS}
        saved={saved !== ""}
      />
    </>
  );
}
