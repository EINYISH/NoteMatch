import { resolveNote } from "@/lib/notes";

type Motion = readonly [size: number, roundness: number, alignment: number,
  sharpness: number, speed: number, lag: number];

// 가로로 뻗는 주 그림자부터 가장자리 보조 그림자 순서. DB 태그 순서와 무관하다.
const shadows = ["blossom", "lemon", "berries", "vanilla", "fern", "cedar", "silk"] as const;
export type Shadow = (typeof shadows)[number];

type FamilyProfile = {
  shadow: Shadow;
  outer: "꽃잎" | "목편" | "잎" | "열매" | "감귤 단면" | "방울" | "베일";
  inside: "꽃맥" | "나뭇결" | "잎맥" | "과육" | "방사형 과육" | "리본" | "겹주름";
  motion: Motion;
};

// DB 향조 → 기존 Canvas 도형과 움직임. 노트 및 상품 ID로 향조를 추론하지 않는다.
export const familyProfiles = new Map<string, FamilyProfile>([
  ["플로럴", { shadow: "blossom", outer: "꽃잎", inside: "꽃맥", motion: [60, 90, 40, 30, 40, 60] }],
  ["우디", { shadow: "cedar", outer: "목편", inside: "나뭇결", motion: [40, 30, 90, 60, 20, 50] }],
  ["프레시·머스크", { shadow: "silk", outer: "베일", inside: "겹주름", motion: [20, 80, 10, 10, 30, 40] }],
  ["구르망", { shadow: "vanilla", outer: "방울", inside: "리본", motion: [90, 90, 20, 50, 20, 90] }],
  ["시트러스", { shadow: "lemon", outer: "감귤 단면", inside: "방사형 과육", motion: [10, 20, 20, 90, 90, 10] }],
  ["프루티", { shadow: "berries", outer: "열매", inside: "과육", motion: [50, 90, 20, 80, 60, 30] }],
  ["그린", { shadow: "fern", outer: "잎", inside: "잎맥", motion: [30, 20, 80, 70, 60, 40] }],
]);

export function knownFamilies(names: string[]) {
  return [...new Set(names.map((name) => name.trim()))].flatMap((name) => {
    const profile = familyProfiles.get(name);
    return profile ? [{ name, ...profile }] : [];
  });
}

// 한 상품에 두 형태만 보이게 하고 같은 그림자는 한 번만 선택한다.
export function shadowPair(names: string[]) {
  const selected = new Set(knownFamilies(names).map((p) => p.shadow));
  const [main, side = main] = shadows.filter((key) => selected.has(key));
  return main ? { main, side } : null;
}

// 007의 단순 평균. 미등록 향조가 기존 향조의 비중을 바꾸지 않는다.
export function averageMotion(profiles: FamilyProfile[]): number[] {
  if (!profiles.length) return [50, 50, 50, 50, 50, 50];
  return profiles[0].motion.map((_, i) =>
    profiles.reduce((sum, profile) => sum + profile.motion[i], 0) / profiles.length
  );
}

export function motionFor(names: string[]) {
  return averageMotion(knownFamilies(names));
}

type Tone = { rgb: number[]; grain: number };
export type Layer = Tone & { names: string[] };

// 등록된 별칭은 같은 단계에서 한 번만 섞는다. 원문 라벨과 검색 처리는 호출자가 담당한다.
export function tonesFor(notes: string[]) {
  const names = new Set<string>();
  const tones: Tone[] = [];
  for (const raw of notes) {
    const note = resolveNote(raw);
    const name = note?.name ?? raw.trim();
    if (!name || names.has(name)) continue;
    names.add(name);
    if (note) {
      const rgb = [1, 3, 5].map((i) => parseInt(note.color.slice(i, i + 2), 16));
      tones.push({ rgb, grain: note.grain });
    }
  }
  if (!names.size) return null;
  // 미등록 이름은 표시하되 등록색을 흐리지 않는다. 전부 미등록일 때만 중립값을 쓴다.
  if (!tones.length) tones.push({ rgb: [172, 145, 124], grain: 0.2 });
  const grain = tones.reduce((sum, tone) => sum + tone.grain, 0) / tones.length;
  return { names: [...names], tones, grain };
}

export function layerFor(notes: string[]): Layer | null {
  const layer = tonesFor(notes);
  if (!layer) return null;
  const { names, tones, grain } = layer;
  const rgb = [0, 1, 2].map((i) =>
    Math.round(tones.reduce((total, note) => total + note.rgb[i], 0) / tones.length)
  );
  return { names, rgb, grain };
}
