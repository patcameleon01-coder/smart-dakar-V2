/** Contrôle et compression d'images côté appareil : vérifie le type réel (octets), redimensionne, réencode (supprime l'EXIF, y compris la position GPS). */
export const MAX_INPUT_BYTES = 10 * 1024 * 1024
export const MAX_OUTPUT_BYTES = 2 * 1024 * 1024 // limite du bucket
export const MAX_SIDE = 1600

export function sniffImageType(b: Uint8Array): 'image/jpeg' | 'image/png' | 'image/webp' | null {
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg'
  if (b.length >= 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return 'image/png'
  if (b.length >= 12 && b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) return 'image/webp'
  return null
}

export function fitSize(w: number, h: number, max = MAX_SIDE): { w: number; h: number } {
  const k = Math.min(1, max / Math.max(w, h))
  return { w: Math.max(1, Math.round(w * k)), h: Math.max(1, Math.round(h * k)) }
}

export class ImageError extends Error {
  constructor(public code: 'INVALID_FILE_TYPE' | 'FILE_TOO_LARGE' | 'DECODE_FAILED') { super(code) }
}

export async function prepareImage(file: File): Promise<{ blob: Blob; type: 'image/webp' | 'image/jpeg'; ext: 'webp' | 'jpg' }> {
  if (file.size > MAX_INPUT_BYTES) throw new ImageError('FILE_TOO_LARGE')
  const head = new Uint8Array(await file.slice(0, 16).arrayBuffer())
  if (!sniffImageType(head)) throw new ImageError('INVALID_FILE_TYPE')
  let bmp: ImageBitmap
  try { bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }) } catch { throw new ImageError('DECODE_FAILED') }
  const { w, h } = fitSize(bmp.width, bmp.height)
  const canvas = document.createElement('canvas')
  canvas.width = w; canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new ImageError('DECODE_FAILED')
  ctx.drawImage(bmp, 0, 0, w, h)
  bmp.close?.()
  for (const type of ['image/webp', 'image/jpeg'] as const) {
    for (const q of [0.82, 0.7, 0.55]) {
      const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, type, q))
      if (blob && blob.type === type && blob.size <= MAX_OUTPUT_BYTES) return { blob, type, ext: type === 'image/webp' ? 'webp' : 'jpg' }
    }
  }
  throw new ImageError('FILE_TOO_LARGE')
}
