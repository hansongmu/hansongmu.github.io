'use client';

import { useState } from 'react';
import type { BuildBlock } from '@/content/types';
import { ProjectImage } from './ProjectImage';

type ImageBlock = Extract<BuildBlock, { type: 'image' }>;

/* 이어진 PC 화면 세 장 이상을 한 자리에서 크게 본다. 이름을 누르면 그 화면으로 바뀐다. */
export function ImageGallery({ items }: { items: ImageBlock[] }) {
  const [at, setAt] = useState(0);
  const cur = items[at];
  return (
    <div>
      <div role="group" aria-label="화면 고르기" className="mb-3 flex flex-wrap justify-center gap-1.5">
        {items.map((b, i) => (
          <button
            key={b.src}
            type="button"
            aria-pressed={i === at}
            onClick={() => setAt(i)}
            className={`cursor-pointer rounded-full px-3 py-1.5 text-xs transition-colors ${
              i === at ? 'bg-neutral-900 text-white' : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'
            }`}
          >
            {(b.caption ?? b.alt).split(' - ')[0]}
          </button>
        ))}
      </div>
      <ProjectImage key={cur.src} src={cur.src} alt={cur.alt} caption={cur.caption} video={cur.video} pins={cur.pins} />
    </div>
  );
}
