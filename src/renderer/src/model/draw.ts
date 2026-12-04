// Drawing for text, shapes and stickers on a plain 2D canvas context.
// Both the editor (inside Konva shapes) and the page renderer use these,
// so what you see while editing matches thumbnails, covers and exports.
import type { ShapeElement, StickerElement, TextElement, TextStyle } from '@shared/types'
import { EMOJI_FONTS, fontPx, fontString, requestFont } from './fonts'
import { isLineKind, shapePath } from './shapes'

type Ctx = CanvasRenderingContext2D

// ---------- text ----------

export interface TextLayout {
  lines: string[]
  fontPx: number
  lineH: number
  pad: number
  /** Height the text needs, in px. */
  height: number
  font: string
}

let measureCtx: Ctx | null = null
function measurer(): Ctx {
  if (!measureCtx) measureCtx = document.createElement('canvas').getContext('2d')!
  return measureCtx
}

/** Break text into lines that fit the box width (word wrap, long words split). */
export function layoutText(text: string, style: TextStyle, widthPx: number, pxPerMm: number): TextLayout {
  const px = fontPx(style, pxPerMm)
  const font = fontString(style, px)
  const pad = px * 0.2
  const lineH = px * style.lineHeight
  const ctx = measurer()
  ctx.font = font
  const maxW = Math.max(1, widthPx - 2 * pad)
  const fits = (t: string): boolean => ctx.measureText(t).width <= maxW
  const lines: string[] = []
  /** Start a line with a word; a word wider than the box is split by characters. */
  const startWith = (word: string): string => {
    let chunk = ''
    for (const ch of Array.from(word)) {
      if (chunk && !fits(chunk + ch)) {
        lines.push(chunk)
        chunk = ch
      } else chunk += ch
    }
    return chunk
  }
  for (const para of text.split('\n')) {
    let line = ''
    for (const token of para.split(/(\s+)/)) {
      if (!token) continue
      if (fits(line + token)) line += token
      else if (!line.trim()) line = startWith(token.trimStart())
      else {
        lines.push(line.trimEnd())
        line = startWith(token.trimStart())
      }
    }
    lines.push(line.trimEnd())
  }
  return { lines, fontPx: px, lineH, pad, height: lines.length * lineH + 2 * pad, font }
}

export function drawText(ctx: Ctx, el: TextElement, w: number, pxPerMm: number): TextLayout {
  const s = el.style
  const L = layoutText(el.text, s, w, pxPerMm)
  requestFont(L.font, el.text)
  if (s.highlight) {
    ctx.fillStyle = s.highlight
    ctx.beginPath()
    ctx.roundRect(0, 0, w, L.height, L.fontPx * 0.25)
    ctx.fill()
  }
  ctx.font = L.font
  ctx.textBaseline = 'middle'
  ctx.textAlign = s.align
  const x = s.align === 'left' ? L.pad : s.align === 'right' ? w - L.pad : w / 2
  const outline = s.outlineWidthMm * pxPerMm
  const withShadow = (fn: () => void): void => {
    ctx.save()
    ctx.shadowColor = s.shadowColor
    ctx.shadowBlur = L.fontPx * 0.18
    ctx.shadowOffsetY = L.fontPx * 0.08
    fn()
    ctx.restore()
  }
  L.lines.forEach((line, i) => {
    const y = L.pad + i * L.lineH + L.lineH / 2
    const stroke = (): void => {
      ctx.lineJoin = 'round'
      ctx.lineWidth = outline * 2 // half the stroke sits under the fill
      ctx.strokeStyle = s.outlineColor
      ctx.strokeText(line, x, y)
    }
    const fill = (): void => {
      ctx.fillStyle = s.color
      ctx.fillText(line, x, y)
    }
    if (outline > 0) {
      if (s.shadow) withShadow(stroke)
      else stroke()
      fill()
    } else if (s.shadow) withShadow(fill)
    else fill()
  })
  return L
}

// ---------- shapes ----------

export function drawShape(ctx: Ctx, el: ShapeElement, w: number, h: number, pxPerMm: number): void {
  const s = el.style
  const lw = s.strokeWidthMm * pxPerMm
  ctx.save()
  ctx.globalAlpha *= s.opacity
  if (s.dashed) ctx.setLineDash([lw * 3, lw * 2])
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  if (isLineKind(el.kind)) {
    const color = s.stroke ?? s.fill ?? '#2b2d42'
    const width = Math.max(1, lw)
    const head = Math.min(Math.max(width * 3.5, 6), w / 3)
    const y = h / 2
    const x0 = el.kind === 'doubleArrow' ? head * 0.8 : 0
    const x1 = el.kind === 'line' ? w : w - head * 0.8
    ctx.strokeStyle = color
    ctx.lineWidth = width
    ctx.beginPath()
    ctx.moveTo(x0, y)
    ctx.lineTo(x1, y)
    ctx.stroke()
    ctx.setLineDash([])
    ctx.fillStyle = color
    const arrowHead = (tipX: number, dir: 1 | -1): void => {
      ctx.beginPath()
      ctx.moveTo(tipX, y)
      ctx.lineTo(tipX - dir * head, y - head * 0.6)
      ctx.lineTo(tipX - dir * head, y + head * 0.6)
      ctx.closePath()
      ctx.fill()
    }
    if (el.kind !== 'line') arrowHead(w, 1)
    if (el.kind === 'doubleArrow') arrowHead(0, -1)
  } else {
    const path = shapePath(el.kind, w, h)
    if (s.fill) {
      ctx.fillStyle = s.fill
      ctx.fill(path)
    }
    if (s.stroke && lw > 0) {
      ctx.strokeStyle = s.stroke
      ctx.lineWidth = lw
      ctx.stroke(path)
    }
  }
  ctx.restore()
}

// ---------- stickers ----------

/** Draw a sticker; img is the loaded image for image stickers, null for emoji. Keeps the sticker's shape. */
export function drawSticker(ctx: Ctx, el: StickerElement, w: number, h: number, img: CanvasImageSource | null): void {
  ctx.save()
  ctx.globalAlpha *= el.opacity
  if (el.flipX) {
    ctx.translate(w, 0)
    ctx.scale(-1, 1)
  }
  if (el.source.kind === 'emoji') {
    const size = Math.min(w, h) * 0.86
    ctx.font = `${size.toFixed(1)}px ${EMOJI_FONTS}`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(el.source.char, w / 2, h / 2 + size * 0.05)
  } else if (img) {
    // Fit inside the box without stretching (a template may be used on a differently shaped page).
    const iw = (img as HTMLImageElement).naturalWidth || (img as HTMLCanvasElement).width || 1
    const ih = (img as HTMLImageElement).naturalHeight || (img as HTMLCanvasElement).height || 1
    const k = Math.min(w / iw, h / ih)
    ctx.drawImage(img, (w - iw * k) / 2, (h - ih * k) / 2, iw * k, ih * k)
  }
  ctx.restore()
}
