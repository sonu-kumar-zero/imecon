// Draw a page onto a plain 2D canvas: covers, thumbnails, and (Stage 3) exports.
// Frames mirror the editor's Konva drawing; text, shapes and stickers share draw.ts with it.
import type { Asset, FrameElement, Page, PageElement, PageSize, StickerElement } from '@shared/types'
import { stickerUrl } from '@/store/library'
import { drawShape, drawSticker, drawText } from './draw'
import { assetUrl } from './factory'
import { fontPx, fontString, loadFonts } from './fonts'
import { imageLayout, localScale } from './geometry'
import { cssFilter, filteredSource, loadImage } from './images'

export interface RenderDoc {
  pageSize: PageSize
  assets: Asset[]
}

export interface RenderOptions {
  /** Use downscaled copies of photos no larger than this (fast thumbnails). Full size if unset. */
  maxSource?: number
  /** Draw empty frames as placeholders (true for previews; exports may hide them). */
  placeholders?: boolean
  /**
   * Extra area around the page for printing, in mm. The canvas grows by this much on every
   * side, and frames and rectangles that touch the page edge are extended into it, so no
   * white edge shows after the printer trims the page.
   */
  bleedMm?: number
}

const EDGE_MM = 0.5

/** The element's box in px, extended into the bleed where it touches the page edge. */
function bleedBox(
  el: PageElement,
  W: number,
  H: number,
  pxPerMm: number,
  bleed: number
): { x: number; y: number; w: number; h: number } {
  const box = { x: el.x * W, y: el.y * H, w: el.w * W, h: el.h * H }
  const extendable = el.type === 'frame' || (el.type === 'shape' && (el.kind === 'rect' || el.kind === 'roundRect'))
  if (!bleed || !extendable || Math.abs(el.rotation % 360) > 0.01) return box
  const b = bleed * pxPerMm
  const e = EDGE_MM * pxPerMm
  if (box.x <= e) {
    box.w += box.x + b
    box.x = -b
  }
  if (box.y <= e) {
    box.h += box.y + b
    box.y = -b
  }
  if (box.x + box.w >= W - e) box.w = W + b - box.x
  if (box.y + box.h >= H - e) box.h = H + b - box.y
  return box
}

function roundRect(ctx: CanvasRenderingContext2D, w: number, h: number, r: number): void {
  ctx.beginPath()
  ctx.roundRect(0, 0, w, h, Math.max(0, Math.min(r, w / 2, h / 2)))
}

async function drawFrame(
  ctx: CanvasRenderingContext2D,
  doc: RenderDoc,
  el: FrameElement,
  fw: number,
  fh: number,
  pxPerMm: number,
  opts: RenderOptions
): Promise<void> {
  const r = el.style.radiusMm * pxPerMm
  if (el.style.shadow) {
    ctx.save()
    ctx.shadowColor = 'rgba(0,0,0,0.35)'
    ctx.shadowBlur = 3 * pxPerMm
    ctx.shadowOffsetY = 1.2 * pxPerMm
    ctx.fillStyle = '#ffffff'
    roundRect(ctx, fw, fh, r)
    ctx.fill()
    ctx.restore()
  }

  ctx.save()
  roundRect(ctx, fw, fh, r)
  ctx.clip()
  const asset = el.image && doc.assets.find((a) => a.id === el.image!.assetId)
  if (el.image && asset) {
    try {
      const img = await loadImage(assetUrl(asset))
      const l = imageLayout(fw, fh, asset.width, asset.height, el.image)
      const { sx, sy } = localScale(el.image)
      ctx.translate(l.gx + l.dispW / 2, l.gy + l.dispH / 2)
      ctx.rotate((el.image.rotation * Math.PI) / 180)
      ctx.scale(sx, sy)
      if (opts.maxSource) {
        ctx.drawImage(filteredSource(img, el.image.filters, opts.maxSource), -l.drawW / 2, -l.drawH / 2, l.drawW, l.drawH)
      } else {
        ctx.filter = cssFilter(el.image.filters)
        ctx.drawImage(img, -l.drawW / 2, -l.drawH / 2, l.drawW, l.drawH)
      }
    } catch {
      ctx.fillStyle = '#eeeeee'
      ctx.fillRect(0, 0, fw, fh)
    }
  } else if (opts.placeholders !== false) {
    ctx.fillStyle = '#e4daf8'
    ctx.fillRect(0, 0, fw, fh)
  }
  ctx.restore()

  const bw = el.style.borderWidthMm * pxPerMm
  if (bw > 0) {
    ctx.strokeStyle = el.style.borderColor
    ctx.lineWidth = bw
    ctx.beginPath()
    ctx.roundRect(bw / 2, bw / 2, fw - bw, fh - bw, Math.max(0, Math.min(r - bw / 2, fw / 2, fh / 2)))
    ctx.stroke()
  }
}

async function stickerImage(doc: RenderDoc, el: StickerElement): Promise<HTMLImageElement | null> {
  const url = stickerUrl(el.source, doc.assets)
  if (!url) return null
  try {
    return await loadImage(url)
  } catch {
    return null
  }
}

/** Draw a page. widthPx is the trimmed page width; bleed (if any) is added around it. */
export async function renderPage(
  doc: RenderDoc,
  page: Pick<Page, 'background' | 'elements'>,
  widthPx: number,
  opts: RenderOptions = {}
): Promise<HTMLCanvasElement> {
  const { widthMm, heightMm } = doc.pageSize
  const W = Math.max(1, Math.round(widthPx))
  const H = Math.max(1, Math.round((widthPx * heightMm) / widthMm))
  const pxPerMm = W / widthMm

  // Make sure fonts are ready, or the first render shows fallback fonts.
  await loadFonts(
    page.elements.flatMap((e) => (e.type === 'text' ? [{ font: fontString(e.style, fontPx(e.style, pxPerMm)), text: e.text }] : []))
  )
  // Load all images before drawing so drawing happens in one go.
  const stickers = new Map<string, HTMLImageElement | null>()
  await Promise.all(page.elements.map(async (e) => e.type === 'sticker' && stickers.set(e.id, await stickerImage(doc, e))))

  const bleed = opts.bleedMm ?? 0
  const B = Math.round(bleed * pxPerMm)
  const canvas = document.createElement('canvas')
  canvas.width = W + 2 * B
  canvas.height = H + 2 * B
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = page.background
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.translate(B, B)

  for (const el of page.elements) {
    const { x, y, w, h } = bleedBox(el, W, H, pxPerMm, bleed)
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate((el.rotation * Math.PI) / 180)
    if (el.type === 'frame') await drawFrame(ctx, doc, el, w, h, pxPerMm, opts)
    else if (el.type === 'text') drawText(ctx, el, w, pxPerMm)
    else if (el.type === 'shape') drawShape(ctx, el, w, h, pxPerMm)
    else if (el.type === 'sticker') drawSticker(ctx, el, w, h, stickers.get(el.id) ?? null)
    ctx.restore()
  }
  return canvas
}
