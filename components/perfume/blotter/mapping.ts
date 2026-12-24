import { layerFor, motionFor } from "../visual/profile";
import { resolveNote } from "@/lib/notes";

export const stages = ["top", "middle", "base"] as const;
const art = new Map([
  ["플로럴", ["꽃잎", "꽃맥"]],
  ["우디", ["목편", "나뭇결"]],
  ["그린", ["잎", "잎맥"]],
  ["프루티", ["열매", "과육"]],
  ["시트러스", ["감귤 단면", "방사형 과육"]],
  ["구르망", ["방울", "리본"]],
  ["프레시·머스크", ["베일", "겹주름"]],
]);

export function recipe(families: string[]) {
  const known = [...new Set(families)].filter((f) => art.has(f));
  known.sort((a, b) => {
    const x = motionFor([a]),
      y = motionFor([b]);
    return x[2] - y[2] || y[1] - x[1] || a.localeCompare(b, "ko");
  });
  const first = known[0],
    last = known.at(-1);
  const [size, round, align, sharp, speed, lag] = motionFor(known);
  const outer = (first && art.get(first)?.[0]) ?? "번짐",
    inside = (last && art.get(last)?.[1]) ?? "";
  const time = 4 - 0.03 * speed,
    delay = 0.01 * lag;
  return {
    outer,
    inside,
    first,
    last,
    size,
    round,
    align,
    sharp,
    time,
    delay,
    duration: time + delay,
  };
}
const colorDistance = (a: number[], b: number[]) =>
  a.reduce((sum, c, k) => sum + (c - b[k]) ** 2, 0);
// 겹치는 원료색이 세 개 이상이면 가장 먼 두 색을 기준으로 나눠 평균한다.
function palette(notes: { rgb: number[] }[]): [number[], number[]] {
  const colors = notes.map((n) => n.rgb);
  if (colors.length <= 2) return [colors[0], colors[1] ?? colors[0]];
  const list = colors.slice().sort((a, b) => a.join().localeCompare(b.join()));
  let maxD = -1,
    a = list[0],
    b = list[0];
  for (const x of list)
    for (const y of list) {
      const d = colorDistance(x, y);
      if (d > maxD) {
        maxD = d;
        a = x;
        b = y;
      }
    }
  if (!maxD) return [a, a];
  const groups: number[][][] = [[], []];
  for (const c of list) groups[+(colorDistance(a, c) > colorDistance(b, c))].push(c);
  const mean = (g: number[][]) =>
    g[0].map((_, k) => Math.round(g.reduce((s, c) => s + c[k], 0) / g.length));
  return [mean(groups[0]), mean(groups[1])];
}

export function inkFor(notes: string[], useDictionary = false) {
  // 같은 대표명이 두 표기로 들어와도 한 단계에서 한 번만 섞는다.
  const names = useDictionary ? notes.map((name) => resolveNote(name)?.name ?? name) : notes;
  const layer = layerFor(names);
  if (!layer) return null;
  const tones = layer.names.map((name) => {
    const note = useDictionary && resolveNote(name);
    if (!note) return layerFor([name])!;
    return { rgb: [1, 3, 5].map((i) => parseInt(note.color.slice(i, i + 2), 16)) };
  });
  const [a, b] = palette(tones);
  return { names: layer.names, a, b, rough: layer.grain };
}

// 투명 여백은 사진별로 다르므로 실제 병의 크기만 기준으로 배치한다.
export function placement(
  bounds: { width: number; height: number; x: number; y: number },
  width: number,
  height: number,
) {
  const bw = bounds.width * width,
    bh = bounds.height * height;
  const scale = Math.min(315 / bh, 233 / bw),
    w = bw * scale,
    h = bh * scale;
  return { x: 300 - w, y: 373 - h, w, h, scale, left: bounds.x * width, top: bounds.y * height };
}
export type Ink = NonNullable<ReturnType<typeof inkFor>>;
export type Recipe = ReturnType<typeof recipe>;
export type Placement = ReturnType<typeof placement>;
