'use client';

/**
 * Checks and prepares a product photo in the browser before upload:
 * - rejects non-images, files over 15 MB and photos under 800 px on the long side
 * - warns under 1200 px and for landscape photos (apparel sells best in 3:4 portrait)
 * - re-encodes to WebP (JPEG fallback), max 2000 px: smaller, faster pages, and it strips
 *   EXIF metadata, including GPS location, so a vendor's home address never leaks
 * - flags photos that look very dark or blown out
 */
export interface PreparedImage {
  blob: Blob;
  ext: 'webp' | 'jpg';
  previewUrl: string;
  width: number;
  height: number;
  warnings: string[];
}

const MAX_BYTES = 15 * 1024 * 1024;
const MIN_LONG = 800;
const GOOD_LONG = 1200;
const OUT_LONG = 2000;

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('This file could not be read as a photo. Try a JPG or PNG.'));
    };
    img.src = url;
  });
}

export async function prepareImage(file: File): Promise<PreparedImage> {
  if (!file.type.startsWith('image/') || /svg|gif/.test(file.type)) {
    throw new Error('Please choose a JPG, PNG or WebP photo.');
  }
  if (file.size > MAX_BYTES) throw new Error('This photo is larger than 15 MB. Please choose a smaller one.');

  const img = await loadImage(file);
  const w = img.naturalWidth;
  const h = img.naturalHeight;
  const long = Math.max(w, h);
  if (long < MIN_LONG) {
    throw new Error(`This photo is only ${w}×${h}px. Use at least ${MIN_LONG}px on the long side so buyers can zoom in.`);
  }

  const warnings: string[] = [];
  if (long < GOOD_LONG) warnings.push('Low resolution. 1200px or more looks sharper.');
  if (w > h * 1.05) warnings.push('Landscape photo. Portrait (3:4) shows clothing best.');

  const scale = Math.min(1, OUT_LONG / long);
  const cw = Math.round(w * scale);
  const ch = Math.round(h * scale);
  const canvas = document.createElement('canvas');
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Your browser could not process this photo.');
  ctx.drawImage(img, 0, 0, cw, ch);
  URL.revokeObjectURL(img.src);

  // Brightness check on a small sample
  const sample = document.createElement('canvas');
  sample.width = 48;
  sample.height = 64;
  const sctx = sample.getContext('2d');
  if (sctx) {
    sctx.drawImage(canvas, 0, 0, 48, 64);
    const d = sctx.getImageData(0, 0, 48, 64).data;
    let sum = 0;
    for (let i = 0; i < d.length; i += 4) sum += 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    const avg = sum / (d.length / 4);
    if (avg < 55) warnings.push('Photo looks very dark. Daylight near a window works best.');
    if (avg > 235) warnings.push('Photo looks over-exposed. Colours may be washed out.');
  }

  const toBlob = (type: string) =>
    new Promise<Blob | null>((resolve) => canvas.toBlob((b) => resolve(b), type, 0.86));
  let blob = await toBlob('image/webp');
  let ext: 'webp' | 'jpg' = 'webp';
  if (!blob || blob.type !== 'image/webp') {
    blob = await toBlob('image/jpeg');
    ext = 'jpg';
  }
  if (!blob) throw new Error('Your browser could not process this photo.');

  return { blob, ext, previewUrl: URL.createObjectURL(blob), width: cw, height: ch, warnings };
}
