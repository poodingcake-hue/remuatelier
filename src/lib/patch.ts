// 사진을 '천 조각'으로 오려내는 브라우저 전용 유틸.
// 서버로 사진을 보내지 않고 모두 기기 안에서 처리합니다.

export type Shape = 'round' | 'circle' | 'heart' | 'square';

export const SHAPES: { id: Shape; label: string }[] = [
  { id: 'round', label: '둥근 네모' },
  { id: 'circle', label: '동그라미' },
  { id: 'heart', label: '하트' },
  { id: 'square', label: '네모 그대로' },
];

export type Upload = { id: string; square: string; img: HTMLImageElement };

const SIZE = 512;

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => res(img);
    img.onerror = rej;
    img.src = src;
  });
}

function drawCover(ctx: CanvasRenderingContext2D, img: HTMLImageElement, x: number, y: number, w: number, h: number) {
  const s = Math.max(w / img.width, h / img.height);
  const iw = img.width * s, ih = img.height * s;
  ctx.drawImage(img, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih);
}

/** 업로드한 사진을 정사각형으로 잘라 둡니다 (담요 칸에 쓰임). */
export async function fileToUpload(file: File): Promise<Upload> {
  const url = URL.createObjectURL(file);
  const img = await loadImage(url);
  const c = document.createElement('canvas');
  c.width = c.height = SIZE;
  drawCover(c.getContext('2d')!, img, 0, 0, SIZE, SIZE);
  URL.revokeObjectURL(url);
  const square = c.toDataURL('image/jpeg', 0.88);
  return { id: crypto.randomUUID(), square, img: await loadImage(square) };
}

function shapePath(ctx: CanvasRenderingContext2D, shape: Shape, x: number, y: number, s: number) {
  ctx.beginPath();
  if (shape === 'circle') {
    ctx.arc(x + s / 2, y + s / 2, s / 2, 0, Math.PI * 2);
  } else if (shape === 'heart') {
    const w = s, h = s;
    ctx.moveTo(x + w / 2, y + h * 0.93);
    ctx.bezierCurveTo(x - w * 0.05, y + h * 0.58, x + w * 0.02, y + h * 0.08, x + w * 0.27, y + h * 0.08);
    ctx.bezierCurveTo(x + w * 0.4, y + h * 0.08, x + w * 0.48, y + h * 0.17, x + w / 2, y + h * 0.27);
    ctx.bezierCurveTo(x + w * 0.52, y + h * 0.17, x + w * 0.6, y + h * 0.08, x + w * 0.73, y + h * 0.08);
    ctx.bezierCurveTo(x + w * 0.98, y + h * 0.08, x + w * 1.05, y + h * 0.58, x + w / 2, y + h * 0.93);
  } else if (shape === 'round') {
    const r = s * 0.16;
    ctx.roundRect(x, y, s, s, r);
  } else {
    ctx.rect(x, y, s, s);
  }
  ctx.closePath();
}

/** 와펜처럼 흰 테두리와 바느질 점선을 두른 패치 PNG를 만듭니다. */
export function makeSticker(img: HTMLImageElement, shape: Shape): string {
  const c = document.createElement('canvas');
  c.width = c.height = SIZE;
  const ctx = c.getContext('2d')!;
  const pad = 10, border = 22;
  // 테두리 천
  shapePath(ctx, shape, pad, pad, SIZE - pad * 2);
  ctx.fillStyle = '#fffaf0';
  ctx.fill();
  // 사진
  ctx.save();
  const inner = SIZE - (pad + border) * 2;
  shapePath(ctx, shape, pad + border, pad + border, inner);
  ctx.clip();
  drawCover(ctx, img, pad + border, pad + border, inner, inner);
  ctx.restore();
  // 바느질 점선
  ctx.setLineDash([14, 10]);
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#c4553b';
  shapePath(ctx, shape, pad + border / 2, pad + border / 2, SIZE - (pad + border / 2) * 2);
  ctx.stroke();
  return c.toDataURL('image/png');
}

/** 사진이 없어도 바로 해 볼 수 있도록 천 무늬 샘플을 그립니다. */
export async function sampleUploads(): Promise<Upload[]> {
  const draws: ((ctx: CanvasRenderingContext2D) => void)[] = [
    (ctx) => { // 깅엄
      ctx.fillStyle = '#fffdf8'; ctx.fillRect(0, 0, SIZE, SIZE);
      ctx.fillStyle = 'rgba(140,175,210,.55)';
      for (let i = 0; i < SIZE; i += 64) { ctx.fillRect(i, 0, 32, SIZE); ctx.fillRect(0, i, SIZE, 32); }
    },
    (ctx) => { // 물방울
      ctx.fillStyle = '#f3c9c4'; ctx.fillRect(0, 0, SIZE, SIZE);
      ctx.fillStyle = '#c4553b';
      for (let y = 0; y < SIZE; y += 48) for (let x = (y / 48) % 2 ? 24 : 0; x < SIZE; x += 48) { ctx.beginPath(); ctx.arc(x, y, 7, 0, 7); ctx.fill(); }
    },
    (ctx) => { // 골지
      ctx.fillStyle = '#f7efdc'; ctx.fillRect(0, 0, SIZE, SIZE);
      ctx.fillStyle = '#f4dc8f';
      for (let x = 0; x < SIZE; x += 26) ctx.fillRect(x, 0, 17, SIZE);
    },
    (ctx) => { // 네이비 별점
      ctx.fillStyle = '#454b78'; ctx.fillRect(0, 0, SIZE, SIZE);
      ctx.fillStyle = '#fffdf8';
      for (let y = 20; y < SIZE; y += 56) for (let x = (y / 56) % 2 ? 48 : 20; x < SIZE; x += 56) { ctx.beginPath(); ctx.arc(x, y, 5, 0, 7); ctx.fill(); }
    },
    (ctx) => { // 세이지 누빔
      ctx.fillStyle = '#c9d8b0'; ctx.fillRect(0, 0, SIZE, SIZE);
      ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 4;
      for (let i = -SIZE; i < SIZE * 2; i += 60) { ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + SIZE, SIZE); ctx.moveTo(i, SIZE); ctx.lineTo(i + SIZE, 0); ctx.stroke(); }
    },
  ];
  return Promise.all(draws.map(async (d) => {
    const c = document.createElement('canvas');
    c.width = c.height = SIZE;
    d(c.getContext('2d')!);
    const square = c.toDataURL('image/png');
    return { id: crypto.randomUUID(), square, img: await loadImage(square) };
  }));
}

export function download(dataUrl: string, name: string) {
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = name;
  a.click();
}

/* ---------- 옷 크기와 오려내기 ---------- */

/** 아기옷 호수별 몸판 너비(대략). 사진 속 옷이 실제로 얼마나 큰지 가늠하는 기준입니다. */
export const GARMENT_SIZES = [
  { id: 60, label: '60', age: '신생아~3개월', width: 22 },
  { id: 70, label: '70', age: '3~6개월', width: 24 },
  { id: 80, label: '80', age: '6~12개월', width: 26 },
  { id: 90, label: '90', age: '12~24개월', width: 28 },
  { id: 100, label: '100', age: '2~3세', width: 30 },
] as const;

/** 담요 한 칸의 실제 크기(cm). 작가님 재단 기준에 맞춰 바꿔 주세요. */
export const PATCH_CM = 15;

/** 오려낼 자리: 중심(cx, cy)과 한 변 길이(frac)를 사진 짧은 변 대비 비율로 둡니다. */
export type Crop = { cx: number; cy: number; frac: number };

export type Garment = Upload & {
  /** 원본 사진 (다시 오릴 때 사용). 샘플 천은 null */
  source: HTMLImageElement | null;
  crop: Crop;
  size: number;
};

export const garmentWidth = (size: number) => GARMENT_SIZES.find((g) => g.id === size)?.width ?? 26;

/** 지금 오린 조각이 실제로 몇 cm쯤인지 (옷이 사진에 꽉 차게 찍혔다고 볼 때) */
export const cropCm = (crop: Crop, size: number) => Math.round(crop.frac * garmentWidth(size) * 10) / 10;

export function clampCrop(c: Crop, img: { width: number; height: number }): Crop {
  const frac = Math.min(1, Math.max(0.2, c.frac));
  const short = Math.min(img.width, img.height);
  const hx = (frac * short) / img.width / 2, hy = (frac * short) / img.height / 2;
  return { frac, cx: Math.min(1 - hx, Math.max(hx, c.cx)), cy: Math.min(1 - hy, Math.max(hy, c.cy)) };
}

/** 원본 사진에서 고른 자리를 정사각형 조각으로 오려 냅니다. */
export async function cutPatch(source: HTMLImageElement, crop: Crop): Promise<{ square: string; img: HTMLImageElement }> {
  const short = Math.min(source.width, source.height);
  const side = crop.frac * short;
  const c = document.createElement('canvas');
  c.width = c.height = SIZE;
  c.getContext('2d')!.drawImage(source, crop.cx * source.width - side / 2, crop.cy * source.height - side / 2, side, side, 0, 0, SIZE, SIZE);
  const square = c.toDataURL('image/jpeg', 0.9);
  return { square, img: await loadImage(square) };
}

/** 사진 파일을 옷 한 벌로 등록합니다. 처음에는 가운데를 담요 한 칸 크기로 오려 둡니다. */
export async function fileToGarment(file: File, size: number): Promise<Garment> {
  const url = URL.createObjectURL(file);
  const raw = await loadImage(url);
  // 큰 사진은 줄여서 보관 (기기 메모리 절약)
  const max = 1400, k = Math.min(1, max / Math.max(raw.width, raw.height));
  const c = document.createElement('canvas');
  c.width = Math.round(raw.width * k); c.height = Math.round(raw.height * k);
  c.getContext('2d')!.drawImage(raw, 0, 0, c.width, c.height);
  URL.revokeObjectURL(url);
  const source = await loadImage(c.toDataURL('image/jpeg', 0.9));
  const crop = clampCrop({ cx: 0.5, cy: 0.5, frac: PATCH_CM / garmentWidth(size) }, source);
  const cut = await cutPatch(source, crop);
  return { id: crypto.randomUUID(), source, crop, size, ...cut };
}

export async function sampleGarments(): Promise<Garment[]> {
  const s = await sampleUploads();
  return s.map((u) => ({ ...u, source: null, crop: { cx: 0.5, cy: 0.5, frac: 1 }, size: 80 }));
}
