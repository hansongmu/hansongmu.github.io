'use client';

import { useEffect, useRef, useState } from 'react';
import { useInView } from 'framer-motion';
import { imageCrops } from '@/content/imageCrops';
import { imageDims } from '@/content/imageDims';
import { displayWidth } from './imageLayout';

interface ProjectImageProps {
  src: string;
  alt: string;
  caption?: string;
  video?: string;
  /** 잘라 보여 주지 않고 화면 전체를 둔다(글의 대표 화면). */
  full?: boolean;
}

/* ai-app ImageZoom과 동일한 라이트박스 — radix 없이 같은 룩앤필/동작을 재현 */
export function ProjectImage({ src, alt, caption, video, full }: ProjectImageProps) {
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
  const crop = full || video ? undefined : imageCrops[src];
  const box = crop ? { w: crop[2], h: crop[3] } : dim;

  const openZoom = () => {
    setActual(false);
    setOpen(true);
  };

  return (
    <figure className="mx-auto w-full" style={{ maxWidth: displayWidth(src, full || !!video) }}>
      <div
        className="relative overflow-hidden rounded-lg border border-neutral-200 bg-neutral-50"
        style={box ? { aspectRatio: `${box.w} / ${box.h}` } : undefined}
      >
        {!loaded && !video && (
          <div
            aria-hidden="true"
            className="absolute inset-0 animate-[shimmer_1.6s_ease-in-out_infinite] bg-[length:200%_100%]"
            style={{
              backgroundImage:
                'linear-gradient(90deg, #f5f5f5 25%, #e9e9e9 37%, #f5f5f5 63%)',
            }}
          />
        )}
        {video ? (
          <video
            ref={videoRef}
            src={video}
            poster={src}
            aria-label={alt}
            muted
            loop
            playsInline
            preload="metadata"
            className="block w-full cursor-zoom-in"
            onLoadedData={() => setLoaded(true)}
            onClick={openZoom}
          />
        ) : (
          // 정적 export: next/image 대신 일반 img 사용
          <img
            ref={imgRef}
            src={src}
            alt={alt}
            // 상세 페이지 한 장에 이미지가 최대 36장(ai-platform)이고 스크린샷 한 장이
            // 500~700KB 다. lazy 가 없으면 진입 즉시 전부 내려받아 초기 로딩이 길어진다.
            // aspectRatio 를 미리 잡아 두므로(imageDims) lazy 를 켜도 CLS 는 0 이다.
            loading="lazy"
            decoding="async"
            className={`cursor-zoom-in transition-opacity duration-500 ${
              crop ? 'absolute max-w-none' : 'w-full'
            } ${loaded ? 'opacity-100' : 'opacity-0'}`}
            style={
              crop && dim
                ? {
                    width: `${(dim.w / crop[2]) * 100}%`,
                    left: `${(-crop[0] / crop[2]) * 100}%`,
                    top: `${(-crop[1] / crop[3]) * 100}%`,
                  }
                : undefined
            }
            onLoad={() => setLoaded(true)}
            onError={() => setLoaded(true)}
            onClick={openZoom}
          />
        )}
      </div>
      {caption && (
        <figcaption className="mt-2 text-center text-xs text-neutral-400">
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
