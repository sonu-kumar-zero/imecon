import { useEffect, useState } from 'react'
import type { ImageFilters } from '@shared/types'

const loaded = new Map<string, Promise<HTMLImageElement>>()

export function loadImage(url: string): Promise<HTMLImageElement> {
  let p = loaded.get(url)
  if (!p) {
    p = new Promise((resolve, reject) => {
      const img = new Image()
      img.crossOrigin = 'anonymous'
      img.onload = () => resolve(img)
      img.onerror = () => {
        loaded.delete(url)
        reject(new Error(`Could not load ${url}`))
      }
      img.src = url
    })
    loaded.set(url, p)
  }
  return p
}

export function useImage(url: string | null): HTMLImageElement | null {
  const [img, setImg] = useState<HTMLImageElement | null>(null)
  useEffect(() => {
    let live = true
    setImg(null)
    if (url) loadImage(url).then((i) => live && setImg(i)).catch(() => {})
    return () => {
      live = false
    }
  }, [url])
  return img
}

export function cssFilter(f: ImageFilters): string {
  const parts: string[] = []
  if (f.grayscale) parts.push('grayscale(1)')
  if (f.sepia) parts.push('sepia(1)')
  if (f.brightness) parts.push(`brightness(${(1 + f.brightness).toFixed(3)})`)
  if (f.contrast) parts.push(`contrast(${(1 + f.contrast).toFixed(3)})`)
  return parts.length ? parts.join(' ') : 'none'
}

const sources = new Map<string, HTMLCanvasElement>()
const MAX_SOURCES = 80

/**
 * A copy of the image with filters baked in, scaled down to at most maxDim.
 * Big photos are slow to redraw on every frame, so the editor draws these.
 */
export function filteredSource(img: HTMLImageElement, filters: ImageFilters, maxDim = 2048): HTMLCanvasElement {
  const filter = cssFilter(filters)
  const key = `${img.src}|${filter}|${maxDim}`
  const hit = sources.get(key)
  if (hit) {
    sources.delete(key)
    sources.set(key, hit)
    return hit
  }
  const k = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight))
  const c = document.createElement('canvas')
  c.width = Math.max(1, Math.round(img.naturalWidth * k))
  c.height = Math.max(1, Math.round(img.naturalHeight * k))
  const ctx = c.getContext('2d')!
  ctx.filter = filter
  ctx.drawImage(img, 0, 0, c.width, c.height)
  sources.set(key, c)
  if (sources.size > MAX_SOURCES) sources.delete(sources.keys().next().value!)
  return c
}

export async function measureImage(url: string): Promise<{ width: number; height: number }> {
  const img = await loadImage(url)
  return { width: img.naturalWidth, height: img.naturalHeight }
}
