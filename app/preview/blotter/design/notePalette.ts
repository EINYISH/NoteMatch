import { inkFor, stages } from "@/components/perfume/blotter/mapping";
import type { Sample } from "../Preview";

// 016 시안용 보정값. 같은 원료라도 탑은 밝게, 베이스는 짙게 표시한다.
const lightness = {
  top: "clamp(61, l + 6, 76)",
  middle: "clamp(48, l, 69)",
  base: "clamp(24, l * .8, 42)",
};

export function notePalette(notes: Pick<Sample, "top" | "middle" | "base">, useDictionary = false) {
  const inks = stages.map((key) => {
    const ink = inkFor(notes[key], useDictionary);
    return ink && ink.a.map((v, i) => (v + ink.b[i]) / 2);
  });
  const present = inks.filter((rgb) => rgb !== null);
  if (!present.length) return null;
  const mean = present[0].map((_, i) =>
    Math.round(present.reduce((sum, rgb) => sum + rgb[i], 0) / present.length),
  );
  const tones = stages.map((key, i) => {
    const rgb = (inks[i] ?? mean).join(" ");
    return `hsl(from rgb(${rgb}) h clamp(28, s * 1.2, 90) ${lightness[key]})`;
  });
  return {
    tones,
    deep: `hsl(from rgb(${mean.join(" ")}) h 43 16)`,
    light: `hsl(from rgb(${mean.join(" ")}) h 53 92)`,
  };
}
