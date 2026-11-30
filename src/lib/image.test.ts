import { describe, expect, it } from 'vitest'
import { fitSize, sniffImageType } from './image'

describe('image', () => {
  it('détecte JPEG/PNG/WebP par signature', () => {
    expect(sniffImageType(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))).toBe('image/jpeg')
    expect(sniffImageType(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toBe('image/png')
    expect(sniffImageType(new Uint8Array([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50]))).toBe('image/webp')
  })
  it('refuse un autre contenu', () => {
    expect(sniffImageType(new Uint8Array([0x3c, 0x73, 0x76, 0x67, 0, 0, 0, 0, 0, 0, 0, 0]))).toBeNull()
  })
  it('réduit sans agrandir', () => {
    expect(fitSize(4000, 2000, 1600)).toEqual({ w: 1600, h: 800 })
    expect(fitSize(800, 600, 1600)).toEqual({ w: 800, h: 600 })
  })
})
