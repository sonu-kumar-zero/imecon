// Turn a book into a PDF or page images. Pages are drawn with the same renderer as
// thumbnails and covers, at the requested resolution.
import { PDFDocument, rgb } from 'pdf-lib'
import type { Book } from '@shared/types'
import { renderPage } from './render'

const MM_TO_PT = 72 / 25.4
export const BLEED_MM = 3
/** Crop marks start this far outside the trim line and are this long. */
const MARK_OFFSET_MM = 2
const MARK_LENGTH_MM = 5

export type Progress = (done: number, total: number) => void

export interface PdfOptions {
  quality: 'print' | 'screen'
  bleed: boolean
  cropMarks: boolean
}

export const PDF_DPI = { print: 300, screen: 150 } as const

function canvasBytes(canvas: HTMLCanvasElement, type: 'image/png' | 'image/jpeg', quality?: number): Promise<Uint8Array> {
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? blob.arrayBuffer().then((b) => resolve(new Uint8Array(b)), reject) : reject(new Error('Could not encode the page image'))),
      type,
      quality
    )
  )
}

/** Free a big canvas's memory right away instead of waiting for garbage collection. */
function release(canvas: HTMLCanvasElement): void {
  canvas.width = canvas.height = 0
}

export async function exportPdf(book: Book, opts: PdfOptions, onProgress?: Progress): Promise<Uint8Array> {
  const { widthMm, heightMm } = book.pageSize
  const dpi = PDF_DPI[opts.quality]
  const bleed = opts.bleed ? BLEED_MM : 0
  // Room outside the bleed for the crop marks.
  const margin = opts.cropMarks ? bleed + MARK_OFFSET_MM + MARK_LENGTH_MM + 1 : bleed
  const pdf = await PDFDocument.create()
  pdf.setTitle(book.title)
  pdf.setCreator('imecon')
  pdf.setProducer('imecon')

  const pageW = (widthMm + 2 * margin) * MM_TO_PT
  const pageH = (heightMm + 2 * margin) * MM_TO_PT
  const trim = { x: margin * MM_TO_PT, y: margin * MM_TO_PT, w: widthMm * MM_TO_PT, h: heightMm * MM_TO_PT }

  for (let i = 0; i < book.pages.length; i++) {
    onProgress?.(i, book.pages.length)
    const canvas = await renderPage(book, book.pages[i], (widthMm * dpi) / 25.4, { placeholders: false, bleedMm: bleed })
    const jpg = await pdf.embedJpg(await canvasBytes(canvas, 'image/jpeg', 0.92))
    release(canvas)
    const page = pdf.addPage([pageW, pageH])
    const b = bleed * MM_TO_PT
    page.drawImage(jpg, { x: trim.x - b, y: trim.y - b, width: trim.w + 2 * b, height: trim.h + 2 * b })
    page.setTrimBox(trim.x, trim.y, trim.w, trim.h)
    page.setBleedBox(trim.x - b, trim.y - b, trim.w + 2 * b, trim.h + 2 * b)
    if (opts.cropMarks) drawCropMarks(page, trim, bleed)
  }
  onProgress?.(book.pages.length, book.pages.length)
  return pdf.save()
}

type PdfPage = ReturnType<PDFDocument['addPage']>

/** Short lines at each corner, outside the bleed, showing where to cut. */
function drawCropMarks(page: PdfPage, trim: { x: number; y: number; w: number; h: number }, bleed: number): void {
  const off = (bleed + MARK_OFFSET_MM) * MM_TO_PT
  const len = MARK_LENGTH_MM * MM_TO_PT
  const line = (x1: number, y1: number, x2: number, y2: number): void =>
    page.drawLine({ start: { x: x1, y: y1 }, end: { x: x2, y: y2 }, thickness: 0.25, color: rgb(0, 0, 0) })
  const xs = [trim.x, trim.x + trim.w]
  const ys = [trim.y, trim.y + trim.h]
  for (const x of xs) {
    for (const y of ys) {
      const dx = x === trim.x ? -1 : 1
      const dy = y === trim.y ? -1 : 1
      line(x + dx * off, y, x + dx * (off + len), y) // horizontal mark
      line(x, y + dy * off, x, y + dy * (off + len)) // vertical mark
    }
  }
}

// ---------- images ----------

export interface ImageOptions {
  format: 'png' | 'jpg'
  /** JPG quality, 0.5..1 */
  quality: number
  /** 0-based page indexes to export. */
  pages: number[]
  /** Width in px, or 'print' for 300 dpi. */
  size: number | 'print'
}

export interface ExportedFile {
  name: string
  bytes: Uint8Array
}

/**
 * Parse a page list like "2-5, 8" (1-based, as people count pages) into 0-based indexes.
 * Returns null if anything in it is not a valid page.
 */
export function parsePageRange(text: string, pageCount: number): number[] | null {
  const out = new Set<number>()
  const parts = text.split(',').map((p) => p.trim()).filter(Boolean)
  if (!parts.length) return null
  for (const part of parts) {
    const m = /^(\d+)\s*(?:[-–]\s*(\d+))?$/.exec(part)
    if (!m) return null
    const a = Number(m[1])
    const b = m[2] ? Number(m[2]) : a
    if (a < 1 || b > pageCount || a > b) return null
    for (let i = a; i <= b; i++) out.add(i - 1)
  }
  return [...out].sort((x, y) => x - y)
}

/** A file-name-safe version of the book title. */
export function safeName(title: string): string {
  return title.replace(/[\\/:*?"<>|]+/g, '').replace(/\s+/g, ' ').trim().slice(0, 80) || 'My book'
}

/** Render the chosen pages one at a time and hand each file to `save` (so big exports don't fill memory). */
export async function exportImages(
  book: Book,
  opts: ImageOptions,
  save: (file: ExportedFile) => Promise<void>,
  onProgress?: Progress
): Promise<number> {
  const widthPx = opts.size === 'print' ? (book.pageSize.widthMm * 300) / 25.4 : opts.size
  const digits = String(book.pages.length).length < 2 ? 2 : String(book.pages.length).length
  for (let n = 0; n < opts.pages.length; n++) {
    onProgress?.(n, opts.pages.length)
    const i = opts.pages[n]
    const canvas = await renderPage(book, book.pages[i], widthPx, { placeholders: false })
    const bytes =
      opts.format === 'png' ? await canvasBytes(canvas, 'image/png') : await canvasBytes(canvas, 'image/jpeg', opts.quality)
    release(canvas)
    await save({ name: `${safeName(book.title)} - page ${String(i + 1).padStart(digits, '0')}.${opts.format}`, bytes })
  }
  onProgress?.(opts.pages.length, opts.pages.length)
  return opts.pages.length
}
