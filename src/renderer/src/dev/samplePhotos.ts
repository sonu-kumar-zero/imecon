// Developer tool: illustrated stand-in "photos" for the bundled ready-made books' previews.
// Each picture is a simple scene (sky, hills, bokeh…) with built-in stickers as props,
// so previews look finished without any stock photos.
import { builtinStickerUrl } from '@/model/stickers'
import { loadImage } from '@/model/images'

export type Theme = 'birthday' | 'travel' | 'baby' | 'christmas'

type Ctx = CanvasRenderingContext2D

/** Small seeded random generator, so the same seed always draws the same picture. */
function rng(seed: number): () => number {
  let a = seed * 2654435761
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const imgs = new Map<string, Promise<HTMLImageElement>>()
function sticker(id: string): Promise<HTMLImageElement> {
  let p = imgs.get(id)
  if (!p) imgs.set(id, (p = loadImage(builtinStickerUrl(id)!)))
  return p
}

function vGradient(ctx: Ctx, w: number, h: number, top: string, bottom: string): void {
  const g = ctx.createLinearGradient(0, 0, 0, h)
  g.addColorStop(0, top)
  g.addColorStop(1, bottom)
  ctx.fillStyle = g
  ctx.fillRect(0, 0, w, h)
}

function bokeh(ctx: Ctx, w: number, h: number, r: () => number, colors: string[], n: number, alpha = 0.35): void {
  const S = Math.min(w, h)
  for (let i = 0; i < n; i++) {
    ctx.globalAlpha = alpha * (0.4 + r() * 0.6)
    ctx.fillStyle = colors[i % colors.length]
    ctx.beginPath()
    ctx.arc(r() * w, r() * h, S * (0.02 + r() * 0.07), 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.globalAlpha = 1
}

/** Rolling hills along the bottom. base = fraction of height where the hill line sits. */
function hills(ctx: Ctx, w: number, h: number, r: () => number, base: number, amp: number, color: string): void {
  const phase = r() * Math.PI * 2
  const freq = 1 + r() * 1.5
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.moveTo(0, h)
  for (let x = 0; x <= w; x += w / 60) {
    ctx.lineTo(x, h * base - Math.sin((x / w) * Math.PI * freq + phase) * h * amp)
  }
  ctx.lineTo(w, h)
  ctx.fill()
}

function mountains(ctx: Ctx, w: number, h: number, r: () => number, base: number, color: string, snow: boolean): void {
  const peaks = 3 + Math.floor(r() * 3)
  const step = w / (peaks - 1)
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.moveTo(0, h)
  const tops: [number, number][] = []
  for (let i = 0; i < peaks; i++) {
    const x = i * step + (r() - 0.5) * step * 0.4
    const y = h * (base - 0.12 - r() * 0.22)
    tops.push([x, y])
    ctx.lineTo(x - step * 0.5, h * base)
    ctx.lineTo(x, y)
    ctx.lineTo(x + step * 0.5, h * base)
  }
  ctx.lineTo(w, h * base)
  ctx.lineTo(w, h)
  ctx.fill()
  if (!snow) return
  ctx.fillStyle = '#ffffff'
  for (const [x, y] of tops) {
    const d = h * 0.06
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x - d * 0.9, y + d)
    ctx.lineTo(x - d * 0.3, y + d * 0.75)
    ctx.lineTo(x, y + d * 1.05)
    ctx.lineTo(x + d * 0.35, y + d * 0.75)
    ctx.lineTo(x + d * 0.9, y + d)
    ctx.fill()
  }
}

function disc(ctx: Ctx, x: number, y: number, rad: number, color: string, alpha = 1): void {
  ctx.globalAlpha = alpha
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.arc(x, y, rad, 0, Math.PI * 2)
  ctx.fill()
  ctx.globalAlpha = 1
}

function snowfall(ctx: Ctx, w: number, h: number, r: () => number, n: number): void {
  const S = Math.min(w, h)
  for (let i = 0; i < n; i++) disc(ctx, r() * w, r() * h, S * (0.003 + r() * 0.008), '#ffffff', 0.5 + r() * 0.5)
}

/** A prop: a sticker centred at (cx, by) with its bottom at `by`, `size` px, with a soft ground shadow. */
async function prop(ctx: Ctx, id: string, cx: number, by: number, size: number, rot = 0, shadow = true): Promise<void> {
  const img = await sticker(id)
  if (shadow) {
    ctx.save()
    ctx.globalAlpha = 0.16
    ctx.fillStyle = '#000'
    ctx.beginPath()
    ctx.ellipse(cx, by - size * 0.04, size * 0.36, size * 0.06, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }
  ctx.save()
  ctx.translate(cx, by - size / 2)
  ctx.rotate((rot * Math.PI) / 180)
  ctx.drawImage(img, -size / 2, -size / 2, size, size)
  ctx.restore()
}

/** Floating sticker (no shadow), centred at (cx, cy). */
const float = (ctx: Ctx, id: string, cx: number, cy: number, size: number, rot = 0): Promise<void> =>
  prop(ctx, id, cx, cy + size / 2, size, rot, false)

const pick = <T,>(r: () => number, list: T[]): T => list[Math.floor(r() * list.length)]

async function birthday(ctx: Ctx, w: number, h: number, r: () => number, v: number): Promise<void> {
  const S = Math.min(w, h)
  const bgs: [string, string][] = [['#ffd6e0', '#ffb3c6'], ['#d9f2ff', '#b5e2ff'], ['#fff1c9', '#ffd98a'], ['#e7dcff', '#cbb8ff'], ['#d7f7ee', '#a8e8d6']]
  const [a, b] = bgs[v % bgs.length]
  vGradient(ctx, w, h, a, b)
  bokeh(ctx, w, h, r, ['#ffffff', '#ff6b57', '#ffc94a', '#7c5cff', '#2ec4b6'], 26)
  // Table top
  ctx.fillStyle = pick(r, ['#ffffff', '#fff6e9', '#ffeef2'])
  ctx.fillRect(0, h * 0.78, w, h * 0.22)
  ctx.fillStyle = 'rgba(0,0,0,0.05)'
  ctx.fillRect(0, h * 0.78, w, h * 0.015)
  const floor = h * 0.86
  switch (v % 4) {
    case 0:
      await float(ctx, 'balloon', w * 0.2, h * 0.28, S * 0.36, -8)
      await float(ctx, 'balloon', w * 0.8, h * 0.24, S * 0.32, 10)
      await prop(ctx, 'cake', w * 0.5, floor, S * 0.5)
      break
    case 1:
      await prop(ctx, 'gift', w * 0.32, floor, S * 0.38, -4)
      await prop(ctx, 'gift', w * 0.62, floor, S * 0.46, 3)
      await float(ctx, 'confetti', w * 0.5, h * 0.25, S * 0.5)
      break
    case 2:
      for (let i = 0; i < 5; i++) await float(ctx, 'balloon', w * (0.15 + i * 0.175), h * (0.3 + (i % 2) * 0.12), S * 0.3, (i - 2) * 6)
      await prop(ctx, 'crown', w * 0.5, floor, S * 0.3)
      break
    default:
      await prop(ctx, 'icecream', w * 0.33, floor, S * 0.4)
      await prop(ctx, 'cake', w * 0.68, floor, S * 0.38)
      await float(ctx, 'flag', w * 0.5, h * 0.12, Math.min(w * 0.9, S * 0.8))
  }
}

async function travel(ctx: Ctx, w: number, h: number, r: () => number, v: number): Promise<void> {
  const S = Math.min(w, h)
  const skies: [string, string][] = [['#5fb8ff', '#d4efff'], ['#ff9a76', '#ffe3b3'], ['#3bb7c4', '#c9f1ef'], ['#7f8cff', '#ffc9de']]
  const [a, b] = skies[v % skies.length]
  vGradient(ctx, w, h, a, b)
  const sunny = v % 4 !== 3
  disc(ctx, w * (0.2 + r() * 0.6), h * (0.16 + r() * 0.12), S * 0.09, sunny ? '#fff4b8' : '#ffffff', 0.95)
  switch (v % 4) {
    case 0: // mountains and a lake
      mountains(ctx, w, h, r, 0.7, '#7d8fb3', true)
      mountains(ctx, w, h, r, 0.76, '#5b6f96', false)
      ctx.fillStyle = '#4fa3d1'
      ctx.fillRect(0, h * 0.76, w, h * 0.24)
      ctx.fillStyle = 'rgba(255,255,255,0.35)'
      for (let i = 0; i < 6; i++) ctx.fillRect(r() * w, h * (0.8 + r() * 0.16), w * (0.05 + r() * 0.1), h * 0.006)
      await prop(ctx, 'tree', w * 0.12, h * 0.8, S * 0.28, 0, false)
      break
    case 1: // beach
      ctx.fillStyle = '#2aa7c9'
      ctx.fillRect(0, h * 0.58, w, h * 0.2)
      ctx.fillStyle = 'rgba(255,255,255,0.4)'
      for (let i = 0; i < 8; i++) ctx.fillRect(r() * w, h * (0.6 + r() * 0.15), w * (0.04 + r() * 0.08), h * 0.006)
      hills(ctx, w, h, r, 0.8, 0.02, '#f6d9a0')
      await prop(ctx, 'palm', w * 0.78, h * 0.97, S * 0.62)
      await prop(ctx, 'suitcase', w * 0.3, h * 0.95, S * 0.26, -6)
      break
    case 2: // green hills and a little plane
      hills(ctx, w, h, r, 0.62, 0.06, '#9ad48a')
      hills(ctx, w, h, r, 0.75, 0.05, '#6fbf73')
      hills(ctx, w, h, r, 0.88, 0.04, '#4ea65a')
      for (let i = 0; i < 4; i++) await prop(ctx, 'tree', w * (0.1 + r() * 0.8), h * (0.72 + r() * 0.12), S * (0.12 + r() * 0.08), 0, false)
      await float(ctx, 'plane', w * 0.7, h * 0.3, S * 0.24, -10)
      await float(ctx, 'cloud', w * 0.25, h * 0.3, S * 0.25)
      break
    default: { // city at dusk
      const n = 9
      for (let i = 0; i < n; i++) {
        const bw = w / n
        const bh = h * (0.25 + r() * 0.35)
        ctx.fillStyle = ['#3d3f6b', '#4a4c80', '#35375c'][i % 3]
        ctx.fillRect(i * bw, h - bh, bw * 0.92, bh)
        ctx.fillStyle = '#ffe08a'
        for (let y = h - bh + bw * 0.2; y < h - bw * 0.2; y += bw * 0.3) {
          for (let x = i * bw + bw * 0.15; x < i * bw + bw * 0.8; x += bw * 0.25) if (r() > 0.45) ctx.fillRect(x, y, bw * 0.12, bw * 0.14)
        }
      }
      await float(ctx, 'pin', w * 0.5, h * 0.3, S * 0.22)
    }
  }
}

async function baby(ctx: Ctx, w: number, h: number, r: () => number, v: number): Promise<void> {
  const S = Math.min(w, h)
  const bgs: [string, string][] = [['#ffe4ec', '#ffd0dd'], ['#dff1ff', '#c6e5ff'], ['#e3f8ef', '#c8efdf'], ['#fff6d6', '#ffeaa8'], ['#efe6ff', '#ddd0ff']]
  const [a, b] = bgs[v % bgs.length]
  vGradient(ctx, w, h, a, b)
  // Polka dots
  const step = S * 0.12
  for (let y = step / 2; y < h; y += step) {
    for (let x = ((y / step) % 2) * step * 0.5; x < w; x += step) disc(ctx, x, y, S * 0.012, '#ffffff', 0.55)
  }
  // Soft blanket
  ctx.fillStyle = pick(r, ['#ffffff', '#fffaf2'])
  ctx.beginPath()
  ctx.moveTo(0, h)
  ctx.lineTo(0, h * 0.8)
  for (let x = 0; x <= w; x += w / 40) ctx.lineTo(x, h * 0.8 + Math.sin((x / w) * Math.PI * 6) * h * 0.012)
  ctx.lineTo(w, h)
  ctx.fill()
  const floor = h * 0.9
  switch (v % 4) {
    case 0:
      await prop(ctx, 'bear', w * 0.5, floor, S * 0.55)
      await float(ctx, 'star', w * 0.2, h * 0.2, S * 0.14, -10)
      await float(ctx, 'star', w * 0.82, h * 0.26, S * 0.1, 12)
      break
    case 1:
      await prop(ctx, 'bunny', w * 0.4, floor, S * 0.5)
      await prop(ctx, 'rattle', w * 0.75, floor, S * 0.3, 15)
      break
    case 2:
      await float(ctx, 'moon', w * 0.5, h * 0.4, S * 0.4)
      await float(ctx, 'cloud', w * 0.22, h * 0.62, S * 0.26)
      await float(ctx, 'cloud', w * 0.8, h * 0.6, S * 0.22)
      break
    default:
      await float(ctx, 'footprints', w * 0.5, h * 0.42, S * 0.48)
      await float(ctx, 'heart', w * 0.82, h * 0.18, S * 0.14, 12)
  }
}

async function christmas(ctx: Ctx, w: number, h: number, r: () => number, v: number): Promise<void> {
  const S = Math.min(w, h)
  switch (v % 4) {
    case 0: // snowy night
      vGradient(ctx, w, h, '#16244d', '#3b5a99')
      disc(ctx, w * 0.8, h * 0.18, S * 0.07, '#fff6d0')
      snowfall(ctx, w, h, r, 90)
      hills(ctx, w, h, r, 0.78, 0.04, '#e9f2ff')
      hills(ctx, w, h, r, 0.88, 0.03, '#ffffff')
      await prop(ctx, 'xmastree', w * 0.3, h * 0.9, S * 0.55)
      await prop(ctx, 'snowman', w * 0.72, h * 0.93, S * 0.42)
      break
    case 1: { // cosy room
      vGradient(ctx, w, h, '#8f1d2c', '#c43a3f')
      bokeh(ctx, w, h, r, ['#ffd98a', '#fff1c9', '#ffb36b'], 34, 0.45)
      ctx.fillStyle = '#6b3b25'
      ctx.fillRect(0, h * 0.8, w, h * 0.2)
      await prop(ctx, 'xmastree', w * 0.5, h * 0.88, S * 0.62)
      await prop(ctx, 'gift', w * 0.22, h * 0.92, S * 0.24, -5)
      await prop(ctx, 'gift', w * 0.78, h * 0.92, S * 0.28, 4)
      break
    }
    case 2: // baubles close-up
      vGradient(ctx, w, h, '#1f5f46', '#2f7d5c')
      bokeh(ctx, w, h, r, ['#ffd98a', '#ffffff'], 30, 0.35)
      await float(ctx, 'ornament', w * 0.32, h * 0.42, S * 0.42, -8)
      await float(ctx, 'ornament', w * 0.7, h * 0.56, S * 0.32, 10)
      await float(ctx, 'candycane', w * 0.55, h * 0.22, S * 0.24, 25)
      break
    default: // snowy day
      vGradient(ctx, w, h, '#a9d4f5', '#eaf6ff')
      snowfall(ctx, w, h, r, 50)
      hills(ctx, w, h, r, 0.7, 0.05, '#ffffff')
      for (let i = 0; i < 5; i++) await prop(ctx, 'xmastree', w * (0.08 + i * 0.21), h * (0.74 + (i % 2) * 0.05), S * (0.2 + r() * 0.1), 0, false)
      hills(ctx, w, h, r, 0.86, 0.025, '#f3f8ff')
      await prop(ctx, 'snowman', w * 0.5, h * 0.95, S * 0.4)
  }
}

const DRAW: Record<Theme, (ctx: Ctx, w: number, h: number, r: () => number, v: number) => Promise<void>> = {
  birthday,
  travel,
  baby,
  christmas
}

/** A JPEG stand-in photo with the given shape (width / height), longest side `long` px. */
export async function samplePhoto(theme: Theme, seed: number, aspect: number, long = 1400): Promise<{ bytes: Uint8Array; width: number; height: number }> {
  const w = Math.round(aspect >= 1 ? long : long * aspect)
  const h = Math.round(aspect >= 1 ? long / aspect : long)
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const ctx = c.getContext('2d')!
  await DRAW[theme](ctx, w, h, rng(seed + 1), seed)
  const blob = await new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('toBlob failed'))), 'image/jpeg', 0.88))
  return { bytes: new Uint8Array(await blob.arrayBuffer()), width: w, height: h }
}
