import type { CSSProperties } from "react";
import type { Placement } from "./mapping";
import { defaultY, gap, heights } from "./positions";

// 600 × 440 장면의 같은 좌표로 선, 라벨, 터치 영역을 계산한다.
export function guidesFor(image: HTMLImageElement, id: number, box: Placement) {
  const sample = document.createElement("canvas");
  const width = sample.width = Math.ceil(box.w * 2);
  const height = sample.height = Math.ceil(box.h * 2);
  const ctx = sample.getContext("2d");
  if (!ctx) return;
  ctx.drawImage(image, box.left, box.top, box.w / box.scale, box.h / box.scale, 0, 0, width, height);
  const { data } = ctx.getImageData(0, 0, width, height);
  const needed = Math.max(3, Math.round(width * 0.014));
  function edge(y: number) {
    if (y < 0 || y >= height) return null;
    let run = 0;
    for (let x = 0; x < width; x++) {
      run = data[(width * y + x) * 4 + 3] >= 92 ? run + 1 : 0;
      if (run >= needed) return x - run + 1;
    }
    return null;
  }
  const anchors = (heights[id] ?? defaultY).map(fraction => {
    let row = Math.round(fraction * height);
    for (let d = 1; edge(row) === null && d < height * 0.12; d++) {
      if (edge(row + d) !== null) row += d;
      else if (edge(row - d) !== null) row -= d;
    }
    const nearby = [-2, -1, 0, 1, 2].map(d => edge(row + d))
      .filter(x => x !== null).sort((a, b) => a - b);
    const x = nearby[Math.floor(nearby.length / 2)] ?? 0;
    return { x: box.x + (x + 0.6) * box.w / width, y: box.y + (row + 0.5) * box.h / height };
  });
  const left = box.x - gap;
  const style = {
    "--span": 60000 / (506 - left) + "cqw",
    "--origin": (300 - (left + 506) / 2) / 6 + "%",
    "--guide-left": left / 6 + "%",
    "--guide-width": (300 - left) / 6 + "%",
  } as CSSProperties;
  const buttons = anchors.map(({ x, y }, i) => {
    const start = Math.max(0, i === 0 ? y - (anchors[1].y - y) / 2 : (anchors[i - 1].y + y) / 2);
    const end = Math.min(440, i === 2 ? y + (y - anchors[1].y) / 2 : (anchors[i + 1].y + y) / 2);
    return {
      top: start / 4.4 + "%", height: (end - start) / 4.4 + "%",
      "--along": (y - start) * 100 / (end - start) + "%",
      "--reach": (x - left) * 100 / (300 - left) + "%",
    } as CSSProperties;
  });
  return { style, buttons };
}
