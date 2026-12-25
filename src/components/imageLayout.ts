import { imageCrops } from '@/content/imageCrops';
import { imageDims } from '@/content/imageDims';

const MAX_HEIGHT = 720;

/** 본문에 보일 부분의 원본 픽셀 크기. */
function shown(src: string, full = false) {
  const crop = full ? undefined : imageCrops[src];
  if (crop) return { w: crop[2], h: crop[3] };
  return imageDims[src];
}

/** 본문에서 차지할 최대 폭(px). 배율 2 캡처를 실제 크기보다 키우지 않고, 세로로 긴 화면은 높이로 묶는다. */
export function displayWidth(src: string, full = false): number | undefined {
  const s = shown(src, full);
  if (!s) return undefined;
  const natural = s.w >= 1600 ? s.w / 2 : s.w;
  return Math.round(Math.min(natural, (MAX_HEIGHT * s.w) / s.h));
}

/** 반 폭으로 줄이면 글자가 읽히지 않는 PC 화면인지. 휴대폰 화면과 작은 창은 아니다. */
export function isWide(src: string): boolean {
  const s = shown(src);
  return !!s && s.w / s.h > 0.75 && s.w >= 1100;
}
