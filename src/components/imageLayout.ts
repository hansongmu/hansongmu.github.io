import { imageCrops } from '@/content/imageCrops';
import { imageDims } from '@/content/imageDims';

const MAX_HEIGHT = 720;
const MAX_PHONE_HEIGHT = 600;

/* 흰 바탕의 구성도와 표. 창처럼 띄우지 않고 테두리만 둔다. */
const DIAGRAMS = new Set(
  [
    ...['159', '169', '170', '175', '179', '191'].map((n) => `ai-platform/${n}`),
    ...['162', '165'].map((n) => `bi/${n}`),
    ...['160', '190'].map((n) => `expense-management/${n}`),
    'work-app-platform/161',
    'attendance/flow',
  ].map((n) => `/projects/${n}.png`),
);

export const isDiagram = (src: string) => DIAGRAMS.has(src);

/** 본문용으로 잘라 줄인 이미지(scripts/gen-shots.py). PNG 가 아니면 원본을 그대로 쓴다. */
export const shotSrc = (src: string) =>
  src.endsWith('.png') ? src.replace('/projects/', '/shots/').replace(/\.png$/, '.webp') : src;

/** 본문에 보일 부분의 원본 픽셀 크기. */
export function shown(src: string): { w: number; h: number } | undefined {
  const crop = imageCrops[src];
  return crop ? { w: crop[2], h: crop[3] } : imageDims[src];
}

export function isPhone(src: string): boolean {
  const s = shown(src);
  return !!s && s.w / s.h < 0.75;
}

/** 본문에서 차지할 최대 폭(px). 배율 2 캡처를 실제 크기보다 키우지 않고, 세로로 긴 화면은 높이로 묶는다. */
export function displayWidth(src: string): number | undefined {
  const s = shown(src);
  if (!s) return undefined;
  const natural = s.w >= 1600 ? s.w / 2 : s.w;
  const maxHeight = isPhone(src) ? MAX_PHONE_HEIGHT : MAX_HEIGHT;
  return Math.round(Math.min(natural, (maxHeight * s.w) / s.h));
}

/** 원본 픽셀 자리를 본문에 보이는 부분에서의 위치(%)로 바꾼다. 잘린 곳이면 없다. */
export function pinAt(src: string, { x, y }: { x: number; y: number }) {
  const s = shown(src);
  if (!s) return undefined;
  const [cx, cy] = imageCrops[src] ?? [0, 0];
  const at = { x: ((x - cx) / s.w) * 100, y: ((y - cy) / s.h) * 100 };
  return at.x >= 0 && at.x <= 100 && at.y >= 0 && at.y <= 100 ? at : undefined;
}

/** 반 폭으로 줄이면 글자가 읽히지 않는 PC 화면인지. 휴대폰 화면과 작은 창은 아니다. */
export function isWide(src: string): boolean {
  const s = shown(src);
  return !!s && !isPhone(src) && s.w >= 1100;
}
