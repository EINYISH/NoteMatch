// 여백을 추가하기 전 사진에 대한 상대 좌표.
export type Bottle = {
  x: number;
  y: number;
  width: number;
  height: number;
  light: boolean;
};

// 두 표현 모두 병의 상대 좌표에서 뚜껑과 바닥을 뺀 24~98%를 세 단계로 나눈다.
export function bottleBody({ x, y, width, height }: Omit<Bottle, "light">) {
  return {
    left: x * 100 + "%",
    top: (y + height * 0.24) * 100 + "%",
    width: width * 100 + "%",
    height: height * 74 + "%",
  };
}

// 투명 배경 또는 밝은 단색 배경을 가정한다. 병 옆에 별도 사진이 있는 경우
// 세로로 가장 길게 이어진 물체를 우선하고, 영역이 모호하면 효과를 생략한다.
export function findBottle(photo: ImageData): Bottle | null {
  // 투명 누끼 사진은 병이 네 변에 닿을 수 있고 흰 라벨도 물체의 일부다.
  let transparent = 0;
  for (let i = 3; i < photo.data.length; i += 4) {
    if (photo.data[i] < 96) transparent++;
  }
  if (transparent > photo.width * photo.height * 0.01) return findSubject(photo, null);
  // 밝은 회색 배경까지 한 덩어리로 잡히면 명도 기준을 낮춰 한 번 더 찾는다.
  return findSubject(photo, 243) ?? findSubject(photo, 218);
}

function findSubject({ data, width, height }: ImageData, threshold: number | null): Bottle | null {
  const columns = new Uint16Array(width);
  const foreground = (x: number, y: number) => {
    const i = 4 * (y * width + x);
    return data[i + 3] >= 96 && (threshold === null || Math.min(data[i], data[i + 1], data[i + 2]) < threshold);
  };
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (foreground(x, y)) columns[x]++;
    }
  }

  let left = 0, right = 0, best = 0;
  for (let x = 0; x < width;) {
    if (columns[x] < height * 0.06) {
      x++;
      continue;
    }
    const start = x;
    let peak = 0;
    while (x < width && columns[x] >= height * 0.06) {
      peak = Math.max(peak, columns[x++]);
    }
    // 한쪽 가장자리에서 위아래를 모두 채운 보조 사진은 제외한다.
    if (threshold !== null && (start === 0 || x === width) && peak >= height * 0.98) continue;
    if (x - start < width * 0.1) continue;
    const score = peak * Math.sqrt(x - start);
    if (score > best) {
      best = score;
      left = start;
      right = x;
    }
  }
  const w = right - left;
  if (!w) return null;
  let top = height, bottom = 0;
  for (let y = 0; y < height; y++) {
    let count = 0;
    for (let x = left; x < right; x++) {
      if (foreground(x, y)) count++;
    }
    if (count >= w * 0.14) {
      top = Math.min(top, y);
      bottom = y + 1;
    }
  }
  const h = bottom - top;
  if (h < height * 0.27 || w > h * 1.65) {
    return null;
  }

  let brightness = 0, samples = 0;
  for (let y = top + Math.floor(h * 0.27); y < bottom; y++) {
    for (let x = left + Math.floor(w * 0.2); x < right - w * 0.2; x++) {
      const i = 4 * (y * width + x);
      if (data[i + 3] < 96) continue;
      brightness += (data[i] + 2 * data[i + 1] + data[i + 2]) / 4;
      samples++;
    }
  }
  if (!samples) return null;
  return {
    x: left / width, y: top / height, width: w / width, height: h / height,
    light: brightness / samples >= 145,
  };
}

export function measureBottle(image: HTMLImageElement): Bottle | null {
  const side = 192;
  const scale = side / Math.max(image.naturalWidth, image.naturalHeight);
  if (!Number.isFinite(scale)) return null;
  const sample = document.createElement("canvas");
  sample.width = Math.max(1, Math.round(image.naturalWidth * scale));
  sample.height = Math.max(1, Math.round(image.naturalHeight * scale));
  const ctx = sample.getContext("2d");
  if (!ctx) return null;
  try {
    ctx.drawImage(image, 0, 0, sample.width, sample.height);
    return findBottle(ctx.getImageData(0, 0, sample.width, sample.height));
  } catch {
    // 최적화되지 않은 외부 이미지 등 픽셀을 읽을 수 없는 경우에도 사진은 유지한다.
    return null;
  }
}
