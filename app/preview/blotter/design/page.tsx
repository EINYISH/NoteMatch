import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { samples } from "../samples";
import DesignPreview from "./DesignPreview";
import { catalogHtml } from "./catalogHtml";

export const metadata = { title: "최종 시안 · 시향지 비교", robots: { index: false, follow: false } };

// 시안의 사진 번호는 DB 상품 번호와 다르다. 시안에 표시된 영문명과 농도를 대조했다.
const products: Record<string, number> = {
  Philosykos: 22,
  "English Pear & Freesia": 1,
  "Miss Dior": 24,
  "Myrrh & Tonka": 18,
  "Lime Basil & Mandarin": 6,
  Orphéon: 9,
  "J’adore": 26,
  "Wood Sage & Sea Salt": 3,
  "Eau Rose": 23,
  "Scarlet Poppy": 21,
  "Eau Duelle": 13,
  "Hypnotic Poison": 19,
};

type Props = PageProps<"/preview/blotter/design">;

async function Design({ searchParams }: Props) {
  await connection();
  const params = await searchParams;
  const all = params.scope === "all";
  let html, items;
  try {
    [html, items] = await Promise.all([
      readFile(join(process.cwd(), "design", "NoteMatch.html"), "utf8"),
      samples(all ? undefined : Object.values(products)),
    ]);
  } catch {
    return <p role="alert">최종 시안이나 향수 데이터를 불러오지 못했어요.</p>;
  }
  // 018 원본 비교 링크는 그대로 둔다. 노트 변경 시에는 이 슬롯을 교체하지 않는다.
  if (params.backdrop !== "original") {
    html = html.replace("${foliage(p)}", '<div class="cast"></div>');
  }
  if (all) {
    const available = items.filter((item) => item.src);
    if (!available.length) return <p>누끼가 있는 공개 상품이 없어요.</p>;
    const catalog = Object.fromEntries(available.map((item) => [item.id, item]));
    return (
      <DesignPreview
        html={catalogHtml(html, available)}
        catalog={catalog}
        compare={false}
        initialId={Number(params.id) || 22}
      />
    );
  }
  const entries = Object.entries(products).map(([name, id]) =>
    [name, items.find((item) => item.id === id) ?? null] as const
  );
  return <DesignPreview html={html} catalog={Object.fromEntries(entries)} compare />;
}

export default function Page(props: Props) {
  if (process.env.NODE_ENV !== "development") notFound();
  return (
    <Suspense fallback={<p>최종 디자인 시안을 불러오는 중…</p>}>
      <Design {...props} />
    </Suspense>
  );
}
