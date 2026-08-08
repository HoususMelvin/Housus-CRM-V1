'use client';
import { useState } from 'react';

export function PhotoGallery({ photos, alt }: { photos: string[]; alt: string }) {
  const [active, setActive] = useState(0);
  if (photos.length === 0) return null;

  return (
    <div className="flex flex-col gap-3">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={photos[active]} alt={alt} className="h-[340px] w-full max-w-[600px] rounded-md object-cover" />
      {photos.length > 1 && (
        <div className="flex gap-2">
          {photos.map((src, i) => (
            <button key={src} onClick={() => setActive(i)} className={`h-16 w-20 flex-shrink-0 overflow-hidden rounded border-2 ${i === active ? 'border-navy' : 'border-transparent'}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
