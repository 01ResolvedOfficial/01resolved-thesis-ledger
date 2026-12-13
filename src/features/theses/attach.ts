// Browser side of thesis images: shrink a picked or pasted image so it fits the 700 KB limit,
// then name it by the SHA-256 of the bytes that will be uploaded.
import { MAX_IMAGE_BYTES, sha256HexBytes } from '@/lib/images';

const encode = (canvas: HTMLCanvasElement, type: string, quality: number) =>
  new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));

const dataUrl = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });

/** WebP where the browser can write it, JPEG otherwise; smaller sizes until it fits. */
export async function prepareImage(file: Blob): Promise<{ hash: string; url: string }> {
  const bitmap = await createImageBitmap(file);
  try {
    for (const edge of [1600, 1200, 900]) {
      const scale = Math.min(1, edge / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(bitmap.width * scale);
      canvas.height = Math.round(bitmap.height * scale);
      canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const webp = await encode(canvas, 'image/webp', 0.85);
      const blob = webp?.type === 'image/webp' ? webp : await encode(canvas, 'image/jpeg', 0.85);
      if (blob && blob.size <= MAX_IMAGE_BYTES) {
        const bytes = new Uint8Array(await blob.arrayBuffer());
        return { hash: await sha256HexBytes(bytes), url: await dataUrl(blob) };
      }
    }
  } finally {
    bitmap.close();
  }
  throw new Error('This image is too large, even after shrinking it.');
}
