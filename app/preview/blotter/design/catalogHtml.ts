import "server-only";
import { getImageProps } from "next/image";
import { stages } from "@/components/perfume/blotter/mapping";
import { noteSearchTerms } from "@/lib/notes";
import type { ProductSample } from "../samples";
import { notePalette } from "./notePalette";

// 시안이 innerHTML의 본문과 속성에 사용하는 DB 텍스트를 먼저 이스케이프한다.
function escapeHtml(value: string) {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;").replaceAll("'", "&#39;");
}

const styles = `
  .info h1 { font-family: inherit;
    font-size: clamp(33px,3vw,52px); line-height:1.22; font-weight:600; overflow-wrap:anywhere }
  .subtitle { margin-bottom:24px }
  .maker span { letter-spacing:.04em; margin-left:10px; opacity:.65 }
  .swatches { align-items:flex-start }
  .note { min-width:0; padding-inline:5px; overflow-wrap:anywhere; text-wrap:balance }
  .note:disabled { opacity:.58; cursor:default }
  .note:disabled i { background:none; border:1px dashed currentColor; box-shadow:none; transform:none }
  .notes { max-height:3.1em; overflow:hidden }
  .tile .object { max-width:90% }
  .tile .object img { max-width:100%; object-fit:contain }
  @media(max-width:740px) {
    .info h1 { font-size:clamp(26px,7.4vw,36px) }
    .subtitle { margin-bottom:16px }
    .note { font-size:12px; padding-inline:2px }
  }
`;

// 원본은 유지하고 개발용 iframe 사본에서만 시안 전용 데이터와 표시 필드를 교체한다.
export function catalogHtml(source: string, rows: ProductSample[], useDictionary = false) {
  const brands = [...new Set(rows.map((row) => row.brand))];
  const makers = brands.map((brand) => [escapeHtml(brand), ""]);
  const families = ["전체", ...new Set(rows.flatMap((row) => row.families.map(escapeHtml)))];
  const items = rows.map((row, id) => {
    const palette = notePalette(row, useDictionary);
    const groups = stages.map((stage) => row[stage].map((n) => n.trim()).filter(Boolean).map(escapeHtml));
    // id는 시안 내부의 배열 위치이며 상품 연결에는 항상 dbId를 쓴다.
    return {
      id, dbId: row.id, photo: id, maker: brands.indexOf(row.brand),
      name: escapeHtml(row.name), ml: row.volume, price: row.price,
      tags: row.families.map(escapeHtml),
      notes: [...new Set(groups.flat())],
      // 검색어만 확장한다. 상품 표기와 시안의 듀프 계산에는 원문만 전달한다.
      searchTerms: useDictionary
        ? [...new Set(stages.flatMap((key) => row[key].flatMap(noteSearchTerms)).map(escapeHtml))]
        : [],
      labels: groups.map((group) => group.join(" · ")),
      tones: palette
        ? [...palette.tones, palette.deep, palette.light]
        : ["#d9d4cc", "#c4bcb3", "#998e83", "#342d28", "#f6f4ef"],
    };
  });
  const photos = rows.map(({ src }) => {
    const { props } = getImageProps({ src: src!, alt: "", width: 192, height: 220 });
    return escapeHtml(props.src);
  });
  const data = JSON.stringify({ makers, families, items, photos }).replaceAll("<", "\\u003c");

  let html = source;
  // 시안 구조가 바뀌면 예시 상품과 DB 상품이 섞이지 않도록 즉시 중단한다.
  function replace(pattern: RegExp, value: string) {
    if (!pattern.test(html)) throw new Error(`시안의 상품 영역을 찾지 못했습니다. ${pattern.source}`);
    html = html.replace(pattern, () => value);
  }
  replace(/const photos=.+;/, "");
  replace(/<\/style>/, styles + "</style>");
  replace(/디자인 시안에 표시된 가격과 향 노트는 예시입니다\./, "누끼가 있는 공개 상품 · 시향지 테스트");
  replace(/향수, 브랜드, 노트 검색/g, "향수, 브랜드, 향조, 노트 검색");
  replace(/p\.name,p\.en,p\.type,/, 'p.name,"#"+p.dbId,...p.searchTerms,');
  replace(/const height=\(\{45:.+;/, "const height=68;");
  replace(/<img alt="" draggable=/, '<img loading="lazy" alt="" draggable=');
  replace(/class="product" data-open=/, 'class="product" data-product="${p.dbId}" data-open=');
  replace(/<div class="still">.*<\/div>/, '<div class="still" data-product="${p.dbId}"></div>');
  replace(/<p class="maker">[\s\S]*?<p class="desc">.*?<\/p>/, `
    <p class="maker">\${makers[p.maker][0]}<span>№ \${p.dbId}</span></p>
    <h1 tabindex="-1">\${p.name}</h1>
    <p class="subtitle">\${p.tags.join(' · ')} <span>· \${p.ml}ml</span></p>`);
  replace(/<div class="swatches">.*<\/div>/, `
    <div class="swatches">\${p.labels.map((n,i)=>\`
      <button class="note" data-note="\${i}" style="--tone:\${p.tones[i]}" \${n?'':'disabled'}>
        <i></i><small>\${['TOP','MIDDLE','BASE'][i]}</small>\${n||'미등록'}
      </button>\`).join('')}</div>`);
  replace(/const makers=[\s\S]*?(?=const money=)/, "const {makers,families,items,photos}=" + data + ";\n");
  return html;
}
