// Images in a thesis: checked by their bytes, never by a name or a claimed type, and named
// by their SHA-256. Pure.

export const MAX_IMAGES = 4;
/** After the browser shrinks it; matches the database check. */
export const MAX_IMAGE_BYTES = 700 * 1024;

export type ImageMime = 'image/png' | 'image/jpeg' | 'image/webp' | 'image/gif';

const starts = (b: Uint8Array, sig: readonly number[], at = 0) => sig.every((v, i) => b[at + i] === v);

/** The image type the bytes really are, or null. SVG and anything else is refused. */
export function sniffImage(b: Uint8Array): ImageMime | null {
  if (starts(b, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return 'image/png';
  if (starts(b, [0xff, 0xd8, 0xff])) return 'image/jpeg';
  if (starts(b, [0x52, 0x49, 0x46, 0x46]) && starts(b, [0x57, 0x45, 0x42, 0x50], 8)) return 'image/webp';
  if (starts(b, [0x47, 0x49, 0x46, 0x38])) return 'image/gif';
  return null;
}

export async function sha256HexBytes(b: Uint8Array): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', b as Uint8Array<ArrayBuffer>);
  return [...new Uint8Array(digest)].map((x) => x.toString(16).padStart(2, '0')).join('');
}
