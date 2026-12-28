import { averageMotion, knownFamilies, tonesFor } from "../visual/profile";

export function recipe(families: string[]) {
  const known = knownFamilies(families);
  known.sort((a, b) =>
    a.motion[2] - b.motion[2] || b.motion[1] - a.motion[1] || a.name.localeCompare(b.name, "ko")
  );
  const first = known[0], last = known.at(-1);
  const [size, round, align, sharp, speed, lag] = averageMotion(known);
  const outer = first?.outer ?? "번짐", inside = last?.inside ?? "";
  // 향조마다 번지는 속도가 다르다. 0.7~2.2초 안에 끝난다
  const time = 2 - 0.015 * speed,
    delay = 0.005 * lag;
  return {
    outer,
    inside,
    first: first?.name,
    last: last?.name,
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

export function inkFor(notes: string[]) {
  const layer = tonesFor(notes);
  if (!layer) return null;
  const [a, b] = palette(layer.tones);
  // 비교 화면은 기존 a, b를 사용하고 상세만 등록 순서의 원료색으로 그린다.
  const pigments = layer.tones.slice(0, 3).map(tone => tone.rgb);
  return { names: layer.names, a, b, rough: layer.grain, pigments };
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
