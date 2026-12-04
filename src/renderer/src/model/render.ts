// Draw a page onto a plain 2D canvas. Used for the cover preview on save,
// and in Stage 3 for PNG/JPG/PDF export. Mirrors the editor's Konva drawing.
import type { Book, Page } from '@shared/types'
import { assetUrl } from './factory'
import { imageLayout, localScale } from './geometry'
import { cssFilter, loadImage } from './images'

function roundRect(ctx: CanvasRenderingContext2D, w: number, h: number, r: number): void {
  ctx.beginPath()
  ctx.roundRect(0, 0, w, h, Math.min(r, w / 2, h / 2))
}

export async function renderPage(book: Book, page: Page, widthPx: number): Promise<HTMLCanvasElement> {
  const { widthMm, heightMm } = book.pageSize
  const W = Math.round(widthPx)
  const H = Math.round((widthPx * heightMm) / widthMm)
  const pxPerMm = W / widthMm
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = page.background
  ctx.fillRect(0, 0, W, H)

  for (const el of page.elements) {
    if (el.type !== 'frame') continue
    const fw = el.w * W
    const fh = el.h * H
    const r = el.style.radiusMm * pxPerMm
    ctx.save()
    ctx.translate(el.x * W, el.y * H)
    ctx.rotate((el.rotation * Math.PI) / 180)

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
    const asset = el.image && book.assets.find((a) => a.id === el.image!.assetId)
    if (el.image && asset) {
      try {
        const img = await loadImage(assetUrl(asset))
        const l = imageLayout(fw, fh, asset.width, asset.height, el.image)
        const { sx, sy } = localScale(el.image)
        ctx.translate(l.gx + l.dispW / 2, l.gy + l.dispH / 2)
        ctx.rotate((el.image.rotation * Math.PI) / 180)
        ctx.scale(sx, sy)
        ctx.filter = cssFilter(el.image.filters)
        ctx.drawImage(img, -l.drawW / 2, -l.drawH / 2, l.drawW, l.drawH)
      } catch {
        ctx.fillStyle = '#eee'
        ctx.fillRect(0, 0, fw, fh)
      }
    } else {
      ctx.fillStyle = '#f3eefb'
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
    ctx.restore()
  }
  return canvas
}
