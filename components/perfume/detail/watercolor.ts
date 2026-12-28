import settings from "./wash.json";

const clamp = (x: number) => Math.max(0, Math.min(x, 1));
const smooth = (x: number) => x * x * (3 - 2 * x);
type Layout = typeof settings.desktop;

// 각 원료를 다른 자리에 쌓는다. 종이와 물자국의 모양은 단계가 바뀌어도 유지한다.
function* paint(colors: string[], layout: Layout, width: number, height: number) {
  const visible = colors.length ? colors.slice(0, 3) : ["#AC917C"];
  const areas = layout[visible.length as 1 | 2 | 3];
  const dye = visible.map(hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)));
  const pixels = new Uint8ClampedArray(width * height * 4);
  let seed = 73;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const field = Float32Array.from({ length: 65536 }, () => random() - 0.5);
  function noise(x: number, y: number) {
    const i = Math.floor(x), j = Math.floor(y), k = (i + j * 256) & 65535;
    const u = smooth(x - i), v = smooth(y - j);
    return (1 - v) * (field[k] * (1 - u) + field[(k + 1) & 65535] * u)
      + v * (field[(k + 256) & 65535] * (1 - u) + field[(k + 257) & 65535] * u);
  }
  for (let y = 0; y < height; y++) {
    if (y % 8 === 0) yield;
    for (let x = 0; x < width; x++) {
      const X = x / width, Y = y / height;
      const rough = 0.28 * noise(X * 7, Y * 6) + 0.15 * noise(X * 16, Y * 12)
        + 0.074 * noise(X * 38, Y * 30) + 0.04 * noise(X * 98, Y * 70)
        + 0.024 * noise(x * 0.4, y * 0.4) + 0.012 * (random() - 0.5);
      const t = (y * width + x) * 4, paper = (random() - 0.5) * 9;
      pixels[t] = 254 + paper;
      pixels[t + 1] = 250 + paper;
      pixels[t + 2] = 242 + paper;
      pixels[t + 3] = 255;
      for (let k = 0; k < dye.length; k++) {
        const [cx, cy, rx, ry] = areas[k];
        const u = (X - cx) / rx, v = (Y - cy) / ry;
        const r = Math.sqrt(u * u + v * v) + rough + 0.106 * noise(X * 9 + k * 18, Y * 8);
        if (r > 1.16) continue;
        const density = 0.22 * (1 - Math.min(r, 1)) + 0.21 * (1 - clamp((r - 0.92) * 5))
          + 0.17 * (1 - clamp((r - 0.7) * 10)) + 0.14 * (1 - clamp((r - 0.49) * 15))
          + 0.21 * Math.exp(-((r - 0.96) ** 2) * 940) + 0.18 * Math.exp(-((r - 0.72) ** 2) * 1300);
        const alpha = settings.opacity * density * (1 + 0.37 * noise(x / 27, y / 23)
          + 0.29 * noise(x / 7, y / 8) + 0.3 * (random() - 0.5));
        for (let j = 0; j < 3; j++) pixels[t + j] += (dye[k][j] - pixels[t + j]) * alpha;
      }
    }
  }
  return pixels;
}

// 세 시작점에서 물이 도달하는 시간을 픽셀별로 한 번만 계산한다.
function* delays(small: boolean, layout: Layout, width: number, height: number) {
  const times = new Uint8Array(width * height);
  const offsets = [0.06, 0.22, 0.12];
  for (let y = 0; y < height; y++) {
    if (y % 12 === 0) yield;
    const v = y / height, row = 0.044 * Math.sin(8.5 * v) + 0.022 * Math.sin(25 * v);
    for (let x = 0; x < width; x++) {
      const u = x / width;
      const warp = 0.018 * Math.sin(27 * u + 18 * v) + 0.012 * Math.sin(40 * v - 51 * u)
        + 0.006 * Math.sin(95 * u + 137 * v);
      let radius = 2;
      for (let i = 0; i < layout.front.length; i++) {
        const dx = u - layout.front[i][0], dy = (v - layout.front[i][1]) * (small ? 1.27 : 0.72);
        radius = Math.min(radius, Math.sqrt(dx * dx + dy * dy) * (small ? 1.28 : 2.05) + offsets[i]);
      }
      times[y * width + x] = Math.round(clamp(radius + warp * 1.7 + row * 0.55) * 255);
    }
  }
  return times;
}

export function createWash(canvas: HTMLCanvasElement, layers: string[][], small: boolean) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const width = canvas.width = small ? 520 : 1100;
  const height = canvas.height = small ? 690 : 730;
  const layout = small ? settings.mobile : settings.desktop;
  const raster = ctx.createImageData(width, height);
  const pixels = raster.data;
  const cache = new Map<number, Uint8ClampedArray>();
  const jobs = layers.map(colors => paint(colors, layout, width, height));
  const delayJob = delays(small, layout, width, height);
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  let mask: Uint8Array | undefined;
  let painted = false, goal = -1, frame = 0, work = 0;

  function transition(to: Uint8ClampedArray) {
    if (!ctx) return;
    const delay = mask;
    if (!painted || motion.matches || !delay) {
      pixels.set(to);
      ctx.putImageData(raster, 0, 0);
      painted = true;
      return;
    }
    // 빠르게 다른 노트를 골라도 현재 화면부터 이어서 번진다.
    const from = pixels.slice(), weights = new Uint16Array(256);
    const start = performance.now();
    const tick = (now: number) => {
      const progress = clamp((now - start) / settings.transitionMs);
      for (let j = 0; j < 256; j++) {
        const local = (progress - settings.stagger * j / 255) / (1 - settings.stagger);
        weights[j] = Math.round(256 * smooth(clamp(local)));
      }
      for (let i = 0, q = 0; i < pixels.length; i += 4, q++) {
        const a = weights[delay[q]], b = 256 - a;
        for (let j = i; j < i + 3; j++) pixels[j] = (b * from[j] + a * to[j] + 128) >> 8;
      }
      ctx.putImageData(raster, 0, 0);
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
  }

  // 선택한 색을 먼저 그리고 남은 배경은 짧게 나눠 준비한다.
  function prepare() {
    const end = performance.now() + 6;
    do {
      if (painted && !mask && !motion.matches && layers.length > 1) {
        const part = delayJob.next();
        if (part.done) mask = part.value;
        continue;
      }
      const index = cache.has(goal) ? jobs.findIndex((_, i) => !cache.has(i)) : goal;
      if (index < 0) return;
      const part = jobs[index].next();
      if (part.done) {
        cache.set(index, part.value);
        if (index === goal) transition(part.value);
      }
    } while (performance.now() < end);
    work = window.setTimeout(prepare, 4);
  }
  function select(index: number) {
    goal = index;
    cancelAnimationFrame(frame);
    clearTimeout(work);
    const ready = cache.get(index);
    if (ready) transition(ready);
    work = window.setTimeout(prepare, 0);
  }
  const update = () => select(goal);
  motion.addEventListener("change", update);
  return {
    select,
    stop() {
      cancelAnimationFrame(frame);
      clearTimeout(work);
      motion.removeEventListener("change", update);
    },
  };
}
