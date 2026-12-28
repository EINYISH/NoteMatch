import type { Ink, Recipe, Placement } from "./mapping";
export type BlotterBackground = "studio" | "transparent";
export const scene = { width: 600, height: 440, scale: 2 } as const;
const D = scene.scale,
  pi = Math.PI,
  { sin, cos, exp, pow, sqrt, abs, min, max, floor } = Math;
const clamp = (x: number) => max(0, min(1, x)),
  mix = (a: number, b: number, v: number) => a + (b - a) * v;
const ease = (t: number) => ((t = clamp(t)), t * t * (3 - 2 * t));
const blend = (a: number[], b: number[], x: number) => [
  mix(a[0], b[0], x),
  mix(a[1], b[1], x),
  mix(a[2], b[2], x),
];

function paper(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w * D;
  c.height = h * D;
  return c;
}
function pen(c: HTMLCanvasElement) {
  const g = c.getContext("2d");
  if (!g) throw new Error("Canvas 2D unavailable");
  g.setTransform(D, 0, 0, D, 0, 0);
  return g;
}
let seed = 3907;
function rnd() {
  seed = (1664525 * seed + 1013904223) >>> 0;
  return seed / 4294967296;
}
const tex = Float32Array.from({ length: 65536 }, () => rnd() - 0.5);
const studioSeed = seed;
function noise(x: number, y: number) {
  const a = floor(x),
    b = floor(y),
    l = a & 255,
    r = (a + 1) & 255,
    k = (b & 255) * 256,
    j = ((b + 1) & 255) * 256;
  const u = ease(x - a),
    v = ease(y - b);
  return mix(mix(tex[k + l], tex[k + r], u), mix(tex[j + l], tex[j + r], u), v);
}
function shadow(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  angle: number,
  col: string,
) {
  g.save();
  g.translate(x, y);
  g.rotate(angle);
  g.scale(w, h);
  const fill = g.createRadialGradient(0, 0, 0, 0, 0, 1);
  fill.addColorStop(0, col);
  fill.addColorStop(1, "transparent");
  g.fillStyle = fill;
  g.fillRect(-1, -1, 2, 2);
  g.restore();
}
// 투명 모드에서 먼저 종이를 그렸어도 같은 촬영면을 생성한다.
function studio() {
  seed = studioSeed;
  const c = paper(scene.width, scene.height),
    g = pen(c),
    p = g.createImageData(c.width, c.height),
    a = p.data;
  for (let i = 0; i < a.length; i += 4) {
    const x = ((i / 4) % c.width) / D,
      y = floor(i / 4 / c.width) / D;
    const s = x - 0.75 * y,
      light = 26 * exp(-((s - 83) ** 2) / 42000) + 8 * exp(-((s - 356) ** 2) / 17000);
    const matte =
      8 * exp(-((y - 323) ** 2) / 7100) + 3 * (rnd() - 0.5) + noise(x * 0.02, y * 0.02) * 1.8;
    const v = light + matte - (8 * y) / scene.height;
    a[i] = 227 + v;
    a[i + 1] = 220 + v;
    a[i + 2] = 211 + v;
    a[i + 3] = 255;
  }
  g.putImageData(p, 0, 0);
  return c;
}
let backdrop: HTMLCanvasElement | undefined;
const W = 128,
  H = 342;
function place(g: CanvasRenderingContext2D) {
  g.translate(375, 219);
  g.rotate(0.385);
  g.translate(-W / 2, -H / 2);
}
function foreground(id: number, bottle: HTMLImageElement, box: Placement) {
  const still = paper(scene.width, scene.height),
    sheet = paper(W, H);
  const g = pen(still),
    s = pen(sheet);

  seed = 47201;
  const page = s.createImageData(W * D, H * D);
  for (let i = 0; i < page.data.length; i += 4) {
    const x = ((i / 4) % page.width) / D,
      y = floor(i / 4 / page.width) / D;
    const pulp = noise(x * 0.75, y * 1.5) * 11 + noise(x * 0.09, y * 0.08) * 8 + (rnd() - 0.5) * 13;
    const light = pulp + 3 * cos(y * 0.023) + 3 * cos(x / 53) - (7 * y) / H;
    page.data[i] = 248 + light;
    page.data[i + 1] = 244 + light;
    page.data[i + 2] = 235 + light;
    page.data[i + 3] =
      255 * ease(min(x + 0.25, W - x, y + 0.25, H - y, x + y - 6, W - x + y - 6) * 2);
  }
  s.putImageData(page, 0, 0);
  s.globalCompositeOperation = "source-atop";
  for (let j = 0; j < 3700; j++) {
    const x = rnd() * W,
      y = rnd() * H,
      a = pi * rnd(),
      r = rnd() * 3;
    s.strokeStyle = j % 2 ? "#fffefc66" : "#674b3919";
    s.lineWidth = 0.27;
    s.beginPath();
    s.moveTo(x, y);
    s.lineTo(x + cos(a) * r, y + sin(a) * r);
    s.stroke();
  }
  s.fillStyle = "#ffffffaa";
  s.fillRect(0, 0, 0.9, H);
  s.fillStyle = "#95827477";
  s.fillRect(W - 1, 0, 1, H);
  s.textAlign = "center";
  s.fillStyle = "#594038";
  s.font = "italic 15px Georgia,serif";
  s.fillText("NoteMatch", W / 2, 205);
  s.fillStyle = "#765e54";
  s.font = "9px Georgia,serif";
  s.letterSpacing = "1.35px";
  s.fillText("Nº " + String(id).padStart(3, "0"), W / 2, 225);
  s.fillRect(W / 2 - 10, 184, 20, 0.55);
  g.save();
  place(g);
  g.shadowColor = "#50352636";
  g.shadowOffsetX = 13;
  g.shadowOffsetY = 17;
  g.shadowBlur = 26;
  g.drawImage(sheet, 0, 0, W, H);
  g.shadowColor = "#46321c2b";
  g.shadowOffsetX = 3;
  g.shadowOffsetY = 5;
  g.shadowBlur = 5;
  g.drawImage(sheet, 0, 0, W, H);
  g.restore();

  const { x, y, w, h, scale } = box;
  shadow(g, x + w * 0.86, y + h + 3, w * 0.88, 15, 0.08, "#51352240");
  shadow(g, x + w / 2, y + h + 1, w * 0.54, 9, 0, "#30221d85");
  shadow(g, x + w / 2, y + h, w * 0.38, 4.5, 0, "#312219b5");
  g.save();
  g.shadowColor = "#33221f50";
  g.shadowOffsetX = 18;
  g.shadowOffsetY = 15;
  g.shadowBlur = 24;
  g.drawImage(
    bottle,
    x - box.left * scale,
    y - box.top * scale,
    bottle.naturalWidth * scale,
    bottle.naturalHeight * scale,
  );
  g.restore();
  return still;
}
function woodcut() {
  const plate = paper(W, 182),
    g = pen(plate);
  g.lineCap = "round";
  const line = (p: Path2D, w: number, a: number) => {
    g.strokeStyle = "rgba(0,0,0," + a + ")";
    g.lineWidth = w;
    g.stroke(p);
  };
  for (const side of [-1, 1]) {
    for (let i = 0; i < 13; i++) {
      const p = new Path2D(),
        j = i + 0.5,
        offset = j * 4.45 + 0.8 * sin(i * 2.1);
      for (let y = 11; y <= 173; y++) {
        const knot = exp(-((y - 103) ** 2) / (550 + j * 72));
        const bend = exp(-((y - 58) ** 2) / 790);
        const x =
          61 +
          3.8 * sin(y * 0.047 + 0.2) +
          4.2 * bend +
          side * (offset + 19 * exp(-j * 0.13) * knot) +
          2.9 * sin(y * 0.056 + i * 0.35) * sin(y * 0.024) +
          0.4 * sin(0.15 * y + i);
        if (y === 11) p.moveTo(x, y);
        else p.lineTo(x, y);
      }
      line(p, [1.6, 0.75, 1.08, 0.7, 1.94][i % 5], 0.95);
      if (i % 3 !== 1) {
        g.save();
        g.translate(side * 1.84, 1);
        line(p, 0.53, 0.78);
        g.restore();
      }
    }
  }
  for (let i = 0; i < 4; i++) {
    const h = [29, 23, 17, 10][i],
      w = [18, 13, 8, 4][i],
      p = new Path2D();
    p.moveTo(57, 103 - h);
    p.bezierCurveTo(58 + w * 0.46, 103 - h * 0.62, 59 + w, 115, 58 + w * 0.7, 103 + h * 0.39);
    p.bezierCurveTo(58 + w * 0.35, 103 + h * 0.9, 59, 103 + h, 58, 103 + h);
    p.bezierCurveTo(57 - w * 0.66, 103 + h * 0.5, 58 - w, 103 - h * 0.22, 57, 103 - h);
    p.closePath();
    line(p, [1.36, 0.76, 1.9, 0.9][i], 1);
  }
  const heart = new Path2D("M57 97 Q62 103 58 109 Q54 105 57 97Z");
  g.fillStyle = "#000";
  g.fill(heart);
  return g.getImageData(0, 0, plate.width, plate.height).data;
}
// 꽃심부터 펴지는 꽃맥을 두 겹으로 그린다. 외곽에서 한 번 더 잘라 열매에 새긴다.
function petals() {
  const c = paper(W, 182),
    g = pen(c);
  g.translate(64, 94);
  g.lineCap = "round";
  g.lineJoin = "round";
  function drawLine(d: string, w: number, a: number, fill = 0) {
    const path = new Path2D(d);
    g.strokeStyle = "rgba(0,0,0," + a + ")";
    g.lineWidth = w;
    g.stroke(path);
    if (fill) {
      g.fillStyle = "rgba(0,0,0," + fill + ")";
      g.fill(path);
    }
  }
  for (let ring = 0; ring < 2; ring++) {
    const count = ring ? 6 : 9;
    for (let i = 0; i < count; i++) {
      g.save();
      g.rotate((i * 2 * pi) / count + 0.29 * ring + 0.05 * sin(i * 7));
      const s = (ring ? 0.53 : 1) * (0.94 + 0.055 * sin(6 * i + 1));
      g.scale(s * (ring ? 1.34 : 1), s);
      const outline =
        "M-1 -6 C-8 -17 -27 -32 -12 -54 C-6 -61 -3 -56 1 -57 C8 -64 21 -54 17 -37 C14 -21 7 -11 -1 -6 Z";
      if (ring) {
        g.save();
        g.globalCompositeOperation = "destination-out";
        g.fill(new Path2D(outline));
        g.restore();
      }
      drawLine(outline, ring ? 2.35 : 1.45, 0.98, 0.065);
      for (let j = -3; j <= 3; j++) {
        const dx = 3.9 * j,
          limit = 36 + 10 * cos(j * 0.8) + 7 * sin(j * 4.2 + i);
        drawLine(
          "M0 -7 C" + (dx * 0.09 - 3) + " -19 " + (dx * 1.2 - 1) + " -26 " + dx + " " + -limit,
          j === 0 ? 1.25 : 0.73,
          0.83,
        );
      }
      g.restore();
    }
  }
  g.beginPath();
  g.arc(0, 0, 5.2, 0, pi * 2);
  g.fillStyle = "#000";
  g.fill();
  for (let i = 0; i < 18; i++) {
    g.rotate(pi / 9);
    g.beginPath();
    g.arc(0, 8 + sin(i * 2), 0.92, 0, pi * 2);
    g.fill();
  }
  return g.getImageData(0, 0, c.width, c.height).data;
}

// 외곽과 내부 선은 서로 독립적이다. 같은 선판을 다른 외곽에서도 쓴다.
function linework(kind: Recipe["inside"]) {
  if (kind === "나뭇결") return woodcut();
  if (kind === "꽃맥") return petals();
  const c = paper(W, 182),
    g = pen(c);
  g.lineCap = "round";
  g.lineJoin = "round";
  const line = (d: string, w = 1, a = 0.95) => {
    g.lineWidth = w;
    g.strokeStyle = "rgba(0,0,0," + a + ")";
    g.stroke(new Path2D(d));
  };
  if (kind === "잎맥") {
    line("M59 167 Q72 85 61 15", 2.2);
    for (const sign of [-1, 1])
      for (let j = 0; j < 11; j++) {
        const y = 158 - j * 12 + (sign > 0 ? 4 : 0),
          x = 65 + 2 * sin(y * 0.035 - 1);
        line(`M${x} ${y} q${sign * 18} -7 ${sign * 57} -53`, 1.25);
        line(`M${x + sign * 13} ${y - 8} q${sign * 15} -5 ${sign * 31} -25`, 0.65);
      }
  } else if (kind === "방사형 과육") {
    g.translate(64, 112);
    for (let j = 0; j < 16; j++) {
      g.rotate(pi / 8);
      line("M0 -5 Q2 -21 0 -72", 1.55);
      for (let k = 1; k < 5; k++) {
        const x = k * 4.5;
        line(`M2 -13 Q${x * 0.24} -28 ${x} -60`, 0.67, 0.8);
      }
      line("M1 -45 Q9 -50 17 -42", 1.5);
    }
  } else if (kind === "과육") {
    for (let j = 0; j < 5; j++)
      for (let k = 0; k < 6; k++) {
        const a = (2 * pi * k) / 6 + j * 0.39,
          r = 13 + j * 12;
        g.save();
        g.translate(64 + r * cos(a), 92 + r * sin(a));
        g.rotate(a + pi / 2);
        line("M0 -10 C13 -10 10 10 0 11 C-10 9 -11 -10 0 -10Z", 1.4);
        line("M-5 1 Q-6 -6 0 -7", 0.9);
        g.restore();
      }
  } else if (kind === "리본") {
    for (let i = 0; i < 20; i++) {
      const y = 4 + i * 8;
      line(`M-4 ${y} C36 ${y - 46} 75 ${y + 41} 133 ${y - 12}`, i % 3 ? 1.4 : 3);
      line(`M-4 ${y + 3} C36 ${y - 43} 75 ${y + 44} 133 ${y - 9}`, 0.55);
    }
  } else if (kind === "겹주름") {
    for (let j = 0; j < 28; j++) {
      const x = j * 5 - 10;
      line(`M${x} 0 C${x + 40} 69 ${x - 51} 111 ${x + 13} 182`, 1 + sin(j * 0.73) * 0.44, 0.68);
    }
  }
  return g.getImageData(0, 0, c.width, c.height).data;
}

function geometry(s: Recipe) {
  const width = W * (0.4 + 0.005 * s.size),
    height = width * (1 + s.align / 100);
  const plate = linework(s.inside),
    points = [];
  const leaf = s.outer === "잎",
    drop = s.outer === "방울",
    citrus = s.outer === "감귤 단면";
  const fabric = s.outer === "베일",
    timber = s.outer === "목편";
  for (let row = 0; row < 182 * D; row++) {
    const y = row / D,
      v = (y - 92) / height + 0.5;
    if (v <= 0 || v >= 1) continue;
    for (let col = 0; col < W * D; col++) {
      const x = col / D;
      const cx =
        64 +
        (leaf ? 7 * sin(2 * pi * v + 0.3) : fabric ? 12 * sin(5 * v) : timber ? 5 * cos(6 * v) : 0);
      const u = ((x - cx) * 2) / width,
        grain = noise(0.6 * x, 1.3 * y);
      const theta = Math.atan2(2 * v - 1, u);
      const radial = Math.hypot(u, 2 * v - 1);
      let w = sqrt(4 * v * (1 - v));
      if (leaf) w = pow(sin(pi * v), 0.82 - 0.002 * s.round) * (1 + 0.06 * sin(v * 42) * abs(u));
      if (drop) w = pow(v, 0.97 - 0.002 * s.round) * sqrt(1 - v) * 2.46;
      if (s.outer === "열매") w *= 0.97 + 0.08 * cos(7 * v) - 0.05 * sin(12 * v);
      if (s.outer === "꽃잎") w *= 0.81 + 0.19 * cos(theta * 5 + pi * 0.5);
      if (citrus) w = min(1.05, 2.5 * (1 - v)) * pow(sin(pi * v), 0.26);
      if (fabric) w = pow(sin(pi * v), 0.36) * (0.91 + 0.12 * sin(v * 14));
      if (timber) w = pow(sin(pi * v), 0.29) * (0.91 + 0.08 * cos(v * 12));
      const dist = abs(u) / w;
      if (dist > 1.25) continue;
      const fiber =
        noise(x * 0.115, y * 0.112) * 0.043 + noise(x * 0.24, y * 0.24) * 0.027 + grain * 0.033;
      const rim = min(((w - abs(u)) * width) / 2, v * height, (1 - v) * height) + fiber * 50;
      const edge = ease((rim + 1.3) / (W * (0.12 - 0.001 * s.sharp) * 0.62));
      if (!edge) continue;
      const origin = drop ? 0.63 : 0.5;
      const axis = (v - origin) / (v < origin ? origin : 1 - origin);
      const radialFront = sqrt(max(0, axis * axis * (1 - dist * dist) + dist * dist));
      let front = radialFront;
      if (leaf || timber) front = 0.7 * (1 - v) + 0.3 * dist;
      if (citrus) front = Math.hypot(1 - v, u * 0.37);
      if (fabric) front = 0.74 * v + 0.26 * dist;
      let path = radialFront + 0.035 * sin(u * 18 + 2 * v);
      if (s.inside === "나뭇결") path = 1 - v + sin(11 * u + 2 * v) * 0.045;
      if (s.inside === "잎맥") path = 0.62 * (1 - v) + 0.38 * dist;
      if (s.inside === "겹주름") path = v + 0.04 * cos(u * 10);
      if (s.inside === "방사형 과육") path = Math.hypot((x - 64) / 65, (112 - y) / 84);
      if (s.inside === "리본") path = 0.5 + u * 0.32 + 0.15 * sin(6 * v);
      if (s.inside === "과육") path = 0.8 * radial + 0.09 * (1 + cos(theta * 6));
      const i = 4 * (row * W * D + col);
      const shade =
        0.33 +
        0.16 * v +
        0.12 * noise(x * 0.05, y * 0.04) +
        0.14 * noise(x * 0.1, y * 0.09) +
        0.16 * exp(-((rim - 4) ** 2) / 11) +
        grain * 0.11;
      points.push({
        i,
        u, v, fiber,
        density: 0,
        r: clamp(front + fiber * 0.66),
        path: clamp(path + fiber * 0.2),
        edge,
        shade,
        cut: plate[i + 3],
        phase: v * 8 + u * 2 + fiber,
        blend: ease(0.5 + 0.41 * u + 0.74 * (v - 0.5) + 0.12 * sin(v * 8) + fiber),
        grain,
      });
    }
  }
  return points;
}

// 두 색은 대각선, 세 색은 삼각형으로 배치하고 맞닿는 경계만 부드럽게 섞는다.
export function pigmentAt(
  { u, v, fiber }: { u: number; v: number; fiber: number },
  colors: number[][],
) {
  if (colors.length === 1) return colors[0];
  const x = u + fiber * 1.6 + 0.05 * sin(8 * v);
  const y = 2 * v - 1 + fiber + 0.065 * sin(4 * u + 0.2);
  if (colors.length === 2) return blend(colors[0], colors[1], ease(0.5 + (x * 0.54 + y * 0.9) / 0.65));
  const scores = [-x * 0.86 - y * 0.5, x * 0.86 - y * 0.5, y];
  const high = max(...scores);
  const [a, b, c] = scores.map(score => ease(1 - (high - score) / 0.6));
  return colors[0].map((channel, i) =>
    (a * channel + b * colors[1][i] + c * colors[2][i]) / (a + b + c)
  );
}

export function createPainter(
  canvas: HTMLCanvasElement,
  photo: HTMLImageElement,
  id: number,
  box: Placement,
  s: Recipe,
  spatial = false,
) {
  const still = foreground(id, photo, box),
    g = pen(canvas);
  const points = geometry(s);
  const wash = paper(W, 182),
    drawing = paper(W, 182),
    wg = pen(wash),
    dg = pen(drawing);
  const pigment = wg.createImageData(wash.width, wash.height),
    detail = dg.createImageData(wash.width, wash.height);
  let current: Ink | null = null;
  return function draw(
    ink: Ink | null,
    t: number,
    opacity = 1,
    background: BlotterBackground = "studio",
  ) {
    if (background === "studio") {
      backdrop ??= studio();
      g.drawImage(backdrop, 0, 0, scene.width, scene.height);
    } else {
      // 반투명 그림자가 프레임마다 겹쳐서 진해지지 않도록 지운다.
      g.clearRect(0, 0, scene.width, scene.height);
    }
    g.drawImage(still, 0, 0, scene.width, scene.height);
    if (!ink || !opacity) return;
    if (current !== ink) {
      current = ink;
      const { a, b, rough } = ink;
      const dark = blend(a, b, 0.48).map((c) => c * 0.39);
      for (const p of points) {
        const tone = spatial ? pigmentAt(p, ink.pigments) : blend(a, b, p.blend);
        pigment.data.set(tone, p.i);
        detail.data.set(spatial ? tone.map(channel => channel * 0.39) : dark, p.i);
        p.density = p.shade + 0.18 + rough * p.grain * 0.27;
      }
    }
    const front = sqrt(clamp(t / s.time)),
      inner = sqrt(clamp((t - s.delay) / s.time));
    const pulse = ease((t - s.duration) / 0.7),
      clock = (t - s.duration) * 1.27;
    for (const p of points) {
      const wet = ease((front - p.r + 0.08) / 0.08) * ease(t / 0.2);
      const wave = sin(clock + p.phase) * pulse,
        amount = wet * p.edge * opacity;
      const shade =
        p.density +
        0.1 * max(0, 1 - abs(front - p.r - 0.074) * 11) * (1 - ease((front - 0.9) * 10)) +
        0.046 * wave;
      pigment.data[p.i + 3] = 255 * amount * shade;
      detail.data[p.i + 3] =
        p.cut *
        amount *
        ease((inner - p.path + 0.09) / 0.09) *
        ease((t - s.delay) / 0.17) *
        (0.86 + 0.11 * wave);
    }
    wg.putImageData(pigment, 0, 0);
    dg.putImageData(detail, 0, 0);
    g.save();
    place(g);
    g.drawImage(wash, 0, 0, W, 182);
    g.drawImage(drawing, 0, 0, W, 182);
    g.restore();
  };
}
