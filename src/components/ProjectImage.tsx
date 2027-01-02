'use client';

import { useEffect, useRef, useState } from 'react';
import { useInView } from 'framer-motion';
import { imageDims } from '@/content/imageDims';
import type { Pin } from '@/content/types';
import { displayWidth, isDiagram, isPhone, pinAt, shotSrc, shown } from './imageLayout';

interface ProjectImageProps {
  src: string;
  alt: string;
  caption?: string;
  video?: string;
  /** 글의 대표 화면. 창 아래쪽을 바탕 끝에 붙인다. */
  hero?: boolean;
  pins?: Pin[];
}

/* 점에서 그림 밖까지 선을 긋고 그 끝에 이름을 적는다. 누르면 그대로 크게 보기가 열리게 클릭은 흘려보낸다 */
function PinMark({ src, pin }: { src: string; pin: Pin }) {
  const at = pinAt(src, pin);
  if (!at) return null;
  const bottom = pin.at === 'bottom';
  return (
    <span
      className="pointer-events-none absolute w-[1.5px] -translate-x-1/2 bg-[#0066FF]"
      style={{
        left: `${at.x}%`,
        ...(bottom ? { top: `${at.y}%`, bottom: -16 } : { top: -16, bottom: `${100 - at.y}%` }),
      }}
    >
      <span
        className={`absolute left-1/2 h-2 w-2 -translate-x-1/2 rounded-full bg-[#0066FF] shadow-[0_0_0_4px_rgba(0,102,255,0.22)] ${
          bottom ? '-top-1' : '-bottom-1'
        }`}
      />
      <span
        className={`absolute left-1/2 -translate-x-1/2 whitespace-nowrap text-center ${
          bottom ? 'top-full pt-1' : 'bottom-full pb-1'
        }`}
      >
        <b className="block text-[11px] font-semibold leading-[1.45] text-neutral-900 sm:text-[13px]">{pin.label}</b>
        {pin.sub && <span className="hidden text-[12px] leading-[1.45] text-neutral-500 sm:block">{pin.sub}</span>}
      </span>
    </span>
  );
}

/* ai-app ImageZoom과 동일한 라이트박스 — radix 없이 같은 룩앤필/동작을 재현 */
export function ProjectImage({ src, alt, caption, video, hero, pins = [] }: ProjectImageProps) {
  const [open, setOpen] = useState(false);
  const [actual, setActual] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);

  // 브라우저 캐시로 이미 로드된 이미지는 onLoad가 안 뛸 수 있으므로 마운트 시 complete 확인
  useEffect(() => {
    if (imgRef.current?.complete) setLoaded(true);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open]);

  // 영상은 화면에 들어오면 처음부터 돌고 나가면 멈춘다(Showcase 의 Clip 과 같음). autoPlay 만 두면
  // Chrome 이 화면 밖에서 시작한 영상을 멈춘 채 두는 일이 있었다.
  const videoRef = useRef<HTMLVideoElement>(null);
  const inView = useInView(videoRef, { amount: 0.4 });
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    if (inView) {
      v.currentTime = 0;
      v.play().catch(() => {});
    } else v.pause();
  }, [inView]);

  // 크기맵이 있으면 로드 전에 종횡비를 확보해 화면 튐(CLS)을 0으로 만든다
  const dim = imageDims[src];
  const box = video ? dim : shown(src);
  const diagram = isDiagram(src);
  const phone = isPhone(src);

  const openZoom = () => {
    setActual(false);
    setOpen(true);
  };

  return (
    <figure className="w-full">
      {/* 화면을 옅은 바탕 위에 띄운 창처럼 둔다. 구성도는 띄우지 않고 흰 바탕에 놓는다 */}
      <div
        className={`overflow-hidden rounded-xl border border-black/[0.06] ${
          diagram
            ? 'bg-white p-3 sm:p-6'
            : hero && !phone
              ? 'bg-gradient-to-b from-[#eef1f6] to-[#dfe4ec] px-3 pt-4 sm:px-10 sm:pt-10'
              : 'bg-[#f3f3f5] p-3 sm:p-7'
        }`}
      >
        <div
          className={`relative mx-auto ${pins.some((p) => p.at !== 'bottom') ? 'mt-8 sm:mt-10' : ''} ${
            pins.some((p) => p.at === 'bottom') ? 'mb-8 sm:mb-10' : ''
          }`}
          style={{ maxWidth: displayWidth(src) }}
        >
          <button
            type="button"
            aria-label={`${alt} 크게 보기`}
            onClick={openZoom}
            className={`relative block w-full cursor-zoom-in overflow-hidden bg-white ${
              diagram
                ? ''
                : `shadow-[0_0_0_1px_rgba(15,23,42,0.07),0_12px_32px_-8px_rgba(15,23,42,0.18)] ${
                    phone ? 'rounded-[20px]' : hero ? 'rounded-t-[10px]' : 'rounded-[10px]'
                  }`
            }`}
            style={{
              aspectRatio: box ? `${box.w} / ${box.h}` : undefined,
            }}
          >
            {!loaded && !video && (
              <span
                aria-hidden="true"
                className="absolute inset-0 animate-[shimmer_1.6s_ease-in-out_infinite] bg-[length:200%_100%]"
                style={{
                  backgroundImage: 'linear-gradient(90deg, #f5f5f5 25%, #e9e9e9 37%, #f5f5f5 63%)',
                }}
              />
            )}
            {video ? (
              <video
                ref={videoRef}
                src={video}
                poster={src}
                muted
                loop
                playsInline
                preload="metadata"
                className="block w-full"
              />
            ) : (
              // 정적 export: next/image 대신 일반 img 사용. 본문에는 줄인 webp 를 쓰고 원본은 크게 볼 때만 받는다
              <img
                ref={imgRef}
                src={shotSrc(src)}
                alt={alt}
                // 대표 화면은 첫 화면에 보이므로 바로 받고, 나머지는 가까이 왔을 때 받는다
                loading={hero ? 'eager' : 'lazy'}
                fetchPriority={hero ? 'high' : 'auto'}
                decoding="async"
                className={`block w-full transition-opacity duration-500 ${loaded ? 'opacity-100' : 'opacity-0'}`}
                onLoad={() => setLoaded(true)}
                onError={() => setLoaded(true)}
              />
            )}
          </button>
          {pins.map((p) => (
            <PinMark key={p.label} src={src} pin={p} />
          ))}
        </div>
      </div>
      {caption && (
        <figcaption className="mt-2.5 text-center text-[13px] leading-[1.5] text-neutral-500">
          {caption}
        </figcaption>
      )}
      {open && (
        <div role="dialog" aria-modal="true" aria-label="이미지 확대 보기">
          <div
            className="fixed inset-0 z-[9998] cursor-pointer bg-black/80 animate-[image-zoom-fade-in_0.2s_ease-out]"
            onClick={() => setOpen(false)}
          />
          <button
            type="button"
            aria-label="닫기"
            className="fixed right-5 top-5 z-[10001] flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-black/50 text-white hover:bg-black/70"
            onClick={() => setOpen(false)}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="22"
              height="22"
              aria-hidden="true"
              viewBox="0 0 20 20"
              className="pointer-events-none h-5 w-5"
            >
              <path
                d="M5.5 5.5l9 9m0-9l-9 9"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
            </svg>
          </button>
          {!video && dim && (
            <button
              type="button"
              className="fixed right-[70px] top-5 z-[10001] h-10 cursor-pointer rounded-full bg-black/50 px-4 text-sm text-white hover:bg-black/70"
              onClick={() => setActual((v) => !v)}
            >
              {actual ? '화면에 맞추기' : '원본 크기'}
            </button>
          )}
          <div
            className={
              actual
                ? 'fixed inset-0 z-[9999] overflow-auto outline-none'
                : 'fixed inset-0 z-[9999] flex items-center justify-center px-[5vw] py-[5vh] outline-none'
            }
            onClick={() => setOpen(false)}
          >
            {video ? (
              <video
                src={video}
                aria-label={alt}
                autoPlay
                muted
                loop
                playsInline
                className="block h-auto w-auto max-h-[90vh] max-w-[90vw] cursor-default rounded-lg object-contain"
                onClick={(e) => e.stopPropagation()}
              />
            ) : (
              <img
                src={src}
                alt={alt}
                draggable={false}
                // 원본 크기: 이미지 한 픽셀을 모니터 한 픽셀에 맞춰 다시 줄이지 않는다
                style={actual && dim ? { width: dim.w / window.devicePixelRatio } : undefined}
                className={
                  actual
                    ? 'mx-auto block h-auto max-w-none cursor-zoom-out'
                    : 'block h-auto w-auto max-h-[90vh] max-w-[90vw] cursor-zoom-in rounded-lg object-contain'
                }
                onClick={(e) => {
                  e.stopPropagation();
                  setActual((v) => !v);
                }}
              />
            )}
          </div>
        </div>
      )}
    </figure>
  );
}
