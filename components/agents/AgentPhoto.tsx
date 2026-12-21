"use client";

import Image, { type ImageProps, type StaticImageData } from "next/image";
import { useEffect, useState } from "react";

type Props = Omit<ImageProps, "src"> & {
  src: StaticImageData | string;
  skipWhiten?: boolean;
};

const MAX_DIM = 640;
// Color distance threshold (Euclidean RGB) for matching studio/passport backgrounds from the edges.
const BG_THRESHOLD = 46;
const FEATHER_RANGE = 18;

function sampleCornerBackground(data: Uint8ClampedArray, w: number, h: number): [number, number, number] {
  const coords: [number, number][] = [
    [2, 2],
    [w - 3, 2],
    [Math.floor(w / 2), 2],
    [2, Math.floor(h / 3)],
    [w - 3, Math.floor(h / 3)],
  ];
  let r = 0;
  let g = 0;
  let b = 0;
  let count = 0;
  for (const [x, y] of coords) {
    if (x < 0 || x >= w || y < 0 || y >= h) continue;
    const idx = (y * w + x) * 4;
    if (data[idx + 3] < 128) continue;
    r += data[idx];
    g += data[idx + 1];
    b += data[idx + 2];
    count++;
  }
  return count > 0 ? [r / count, g / count, b / count] : [255, 255, 255];
}

function whitenPassportBackground(img: HTMLImageElement): Promise<string | null> {
  return new Promise((resolve) => {
    // Trim a tiny ~1.5% (2-4px) margin on top/left/right to remove scanner/crop border lines on passport photos.
    const trimX = img.naturalWidth > 40 ? Math.max(2, Math.round(img.naturalWidth * 0.015)) : 0;
    const trimTop = img.naturalHeight > 40 ? Math.max(2, Math.round(img.naturalHeight * 0.015)) : 0;
    const srcW = Math.max(1, img.naturalWidth - trimX * 2);
    const srcH = Math.max(1, img.naturalHeight - trimTop);

    const scale = Math.min(1, MAX_DIM / Math.max(srcW, srcH));
    const w = Math.max(1, Math.round(srcW * scale));
    const h = Math.max(1, Math.round(srcH * scale));

    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      resolve(null);
      return;
    }

    // Draw white base first so any semi-transparent pixels composite onto white.
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, trimX, trimTop, srcW, srcH, 0, 0, w, h);

    let imageData: ImageData;
    try {
      imageData = ctx.getImageData(0, 0, w, h);
    } catch {
      // Tainted canvas (CORS blocked) — fall back to original image.
      resolve(null);
      return;
    }

    const { data } = imageData;
    const [bgR, bgG, bgB] = sampleCornerBackground(data, w, h);

    // If background isn't already pure white, flood-fill from top/left/right borders.
    if (!(bgR > 253 && bgG > 253 && bgB > 253)) {
      const total = w * h;
      const visited = new Uint8Array(total);
      const queue = new Int32Array(total);
      let head = 0;
      let tail = 0;

      const colorDist = (p: number) => {
        const i = p * 4;
        const dr = data[i] - bgR;
        const dg = data[i + 1] - bgG;
        const db = data[i + 2] - bgB;
        return Math.sqrt(dr * dr + dg * dg + db * db);
      };

      const enqueue = (x: number, y: number) => {
        if (x < 0 || x >= w || y < 0 || y >= h) return;
        const p = y * w + x;
        if (visited[p]) return;
        visited[p] = 1;
        if (colorDist(p) <= BG_THRESHOLD + FEATHER_RANGE) {
          queue[tail++] = p;
        }
      };

      // Seed flood-fill from top, left, and right borders (avoid bottom edge where shoulders/shirts sit).
      for (let x = 0; x < w; x++) {
        enqueue(x, 0);
      }
      for (let y = 1; y < Math.floor(h * 0.85); y++) {
        enqueue(0, y);
        enqueue(w - 1, y);
      }

      while (head < tail) {
        const p = queue[head++];
        const d = colorDist(p);
        const i = p * 4;
        if (d <= BG_THRESHOLD) {
          data[i] = 255;
          data[i + 1] = 255;
          data[i + 2] = 255;
        } else {
          // Soft feather at the boundary so hair/shoulders don't get harsh edges.
          const t = (d - BG_THRESHOLD) / FEATHER_RANGE;
          data[i] = Math.round(255 * (1 - t) + data[i] * t);
          data[i + 1] = Math.round(255 * (1 - t) + data[i + 1] * t);
          data[i + 2] = Math.round(255 * (1 - t) + data[i + 2] * t);
        }

        const x = p % w;
        const y = (p - x) / w;
        if (d <= BG_THRESHOLD) {
          enqueue(x + 1, y);
          enqueue(x - 1, y);
          enqueue(x, y + 1);
          enqueue(x, y - 1);
        }
      }

      ctx.putImageData(imageData, 0, 0);
    }

    canvas.toBlob((blob) => {
      resolve(blob ? URL.createObjectURL(blob) : null);
    }, "image/jpeg", 0.92);
  });
}

/**
 * Renders an agent photo and flood-fills non-white studio backgrounds from the
 * borders to pure white (#FFFFFF) on the client (for both remote and bundled photos).
 */
export function AgentPhoto({ src, alt, placeholder, unoptimized, skipWhiten = false, ...rest }: Props) {
  const isRemote = typeof src === "string";
  const rawSrc = isRemote ? src : src.src;
  const shouldProcess = !skipWhiten;
  const [processedUrl, setProcessedUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!shouldProcess) {
      setProcessedUrl(null);
      return;
    }

    let cancelled = false;
    let objectUrl: string | null = null;
    const img = new window.Image();
    img.crossOrigin = "anonymous";
    img.onload = async () => {
      const next = await whitenPassportBackground(img);
      if (cancelled) {
        if (next) URL.revokeObjectURL(next);
        return;
      }
      objectUrl = next;
      setProcessedUrl(next);
    };
    img.src = rawSrc;

    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [shouldProcess, rawSrc]);

  return (
    <Image
      {...rest}
      src={processedUrl ?? src}
      alt={alt}
      placeholder={isRemote || processedUrl ? undefined : placeholder}
      unoptimized={processedUrl ? true : unoptimized}
    />
  );
}
