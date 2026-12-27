import type { Layer } from "./profile";

// 008과 같은 초기 무늬를 모든 제품에서 공유한다.
const grid = new Float32Array(256 * 256);
let seed = 71;
for (let i = 0; i < grid.length; i++) {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  grid[i] = seed / 2147483648 - 1;
}

function noise(x: number, y: number) {
  const a = Math.floor(x), b = Math.floor(y);
  let u = x - a, v = y - b;
  u *= u * (3 - 2 * u);
  v *= v * (3 - 2 * v);
  const i = a & 255, j = (a + 1) & 255;
  const k = (b & 255) * 256, l = ((b + 1) & 255) * 256;
  return (grid[i + k] * (1 - u) + grid[j + k] * u) * (1 - v)
    + (grid[i + l] * (1 - u) + grid[j + l] * u) * v;
}

function ease(t: number) {
  t = Math.max(0, Math.min(1, t));
  return t * t * (3 - 2 * t);
}

// 향조와 노트에 따라 같은 흐름의 좌표, 윤곽, 표면을 바꾼다.
export function drawLayer(
  pixels: ImageData, motion: number[], layer: Layer, light: boolean, elapsed: number,
) {
  const [size, round, align, sharp, speed, lag] = motion.map((value) => value / 100);
  const { width: w, height: h, data } = pixels;
  const peak = Math.max(...layer.rgb, 1);
  const rgb = layer.rgb.map((c) => light ? c * 0.88 : (167 + 0.4 * peak) * (c / peak) ** 1.85);
  const time = elapsed * (0.45 + speed * 1.8);
  const progress = 1 - 0.8 * Math.exp(-elapsed * 3.8);
  const frequency = 1.55 + 6.7 * (1 - size) ** 2;
  const spread = 1.2 + align * align * 4.8;
  const softness = 0.54 - 0.43 * sharp;
  const bend = (1 - align) * 2.7;
  data.fill(0);
  for (let row = 0; row < h; row++) {
    const y = (2 * row / h - 1) / progress;
    if (Math.abs(y) >= 1) continue;
    const phase = time - (y + 1) * lag * 1.85;
    const sway = 0.19 * Math.sin(phase + 2.7 * y) + 0.06 * Math.sin(4.3 * y - phase * 1.2);
    const shift = 0.15 * Math.cos(phase * 0.8);
    const fade = ease((1 - Math.abs(y)) / 0.38);
    for (let col = 0; col < w; col++) {
      const x = (2 * col / w - 1) / progress;
      if (Math.abs(x) >= 1) continue;
      const edge = fade * ease((1 - Math.abs(x)) / 0.32);
      let u = x - sway + 0.24 * y, z = y + shift;
      const a = bend * Math.exp(-2.4 * (u * u + z * z)) * (1 + 0.34 * Math.sin(time));
      const ca = Math.cos(a), sa = Math.sin(a);
      const q = u * ca - z * sa;
      z = u * sa + z * ca;
      u = q;
      for (let f = 2; f <= 8; f *= 2) {
        const amp = (0.33 + 0.42 * (1 - align)) / f;
        u += amp * noise(22 + f * u, 14 + f * z + 0.26 * time);
        z += amp * noise(7 + f * u, 25 + f * z - 0.28 * time);
      }

      const tx = frequency * u, ty = frequency * z / spread + time * 0.42;
      const cloud = 0.64 * noise(tx + 2, ty + 12) + 0.27 * noise(2 * tx, 2 * ty)
        + 0.09 * noise(4 * tx, 4 * ty);
      const dx = u * 0.98, dy = z * 0.82;
      const r = (Math.abs(dx) + Math.abs(dy)) * (1 - round) + Math.sqrt(dx * dx + dy * dy) * round;
      const boundary = 0.5 + 0.27 * size - r + cloud * (0.34 - 0.17 * round);
      const fill = ease((boundary + 0.1) / softness);
      const fine = noise(48 * u, 42 * z / spread + time);
      const ribs = Math.cos(50 * u + cloud * 7 + fine * 0.5 + time);
      const strands = 0.5 + 0.5 * Math.cos((tx + cloud * 0.42) * 6.28 + time * 0.24);
      const silk = 0.46 + 0.42 * strands + 0.12 * ribs;
      const density = (0.68 + 0.36 * cloud) * (1 - align) + silk * align;
      const rim = Math.exp(-Math.abs(boundary) * (0.5 + sharp) * 26);
      const intensity = Math.min(1, (fill * density + 0.18 * rim + 0.10 * ease(1 - r))
        * (1 + fine * layer.grain) * edge * progress * (light ? 1.08 : 1));
      const sheen = light ? 0 : 16 * intensity ** 2;
      const j = 4 * (row * w + col);
      data[j] = rgb[0] + sheen;
      data[j + 1] = rgb[1] + sheen;
      data[j + 2] = rgb[2] + sheen;
      data[j + 3] = 255 * intensity;
    }
  }
}

export function animateLayer(canvas: HTMLCanvasElement, motion: number[], layer: Layer, light: boolean) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const buffer = ctx.createImageData(canvas.width, canvas.height);
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  let frame = 0, previous = -Infinity;
  let visible = true;
  const start = performance.now();

  function paint(now: number) {
    if (now - previous >= 1000 / 30 || reduced.matches) {
      previous = now;
      drawLayer(buffer, motion, layer, light, reduced.matches ? 2 : (now - start) / 1000);
      ctx?.putImageData(buffer, 0, 0);
    }
    if (!reduced.matches) frame = requestAnimationFrame(paint);
  }

  function refresh() {
    cancelAnimationFrame(frame);
    if (visible && !document.hidden) paint(performance.now());
  }
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    refresh();
  });
  observer.observe(canvas);
  reduced.addEventListener("change", refresh);
  document.addEventListener("visibilitychange", refresh);
  refresh();
  return () => {
    observer.disconnect();
    cancelAnimationFrame(frame);
    reduced.removeEventListener("change", refresh);
    document.removeEventListener("visibilitychange", refresh);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  };
}
