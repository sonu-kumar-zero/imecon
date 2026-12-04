import type {
  Asset,
  Book,
  FrameElement,
  FrameImage,
  FrameStyle,
  ImageFilters,
  Page,
  PageElement,
  PageSize,
  PageSizePreset,
  ShapeElement,
  ShapeKind,
  ShapeStyle,
  StickerElement,
  StickerSource,
  Template,
  TextElement,
  TextStyle
} from '@shared/types'
import { DEFAULT_FONT } from './fonts'
import { isLineKind } from './shapes'
import { layoutText } from './draw'

export const uid = (): string => crypto.randomUUID()

export const PAGE_PRESETS: Record<Exclude<PageSizePreset, 'custom'>, { label: string; widthMm: number; heightMm: number }> = {
  square: { label: 'Square', widthMm: 210, heightMm: 210 },
  'a4-portrait': { label: 'A4 Portrait', widthMm: 210, heightMm: 297 },
  'a4-landscape': { label: 'A4 Landscape', widthMm: 297, heightMm: 210 }
}

export function presetSize(preset: Exclude<PageSizePreset, 'custom'>): PageSize {
  return { preset, widthMm: PAGE_PRESETS[preset].widthMm, heightMm: PAGE_PRESETS[preset].heightMm }
}

export function pageSizeLabel(size: PageSize): string {
  const name = size.preset === 'custom' ? 'Custom' : PAGE_PRESETS[size.preset].label
  return `${name} · ${size.widthMm} × ${size.heightMm} mm`
}

export const defaultFilters = (): ImageFilters => ({ grayscale: false, sepia: false, brightness: 0, contrast: 0 })

export const defaultFrameStyle = (): FrameStyle => ({ borderWidthMm: 0, borderColor: '#ffffff', radiusMm: 0, shadow: false })

export const defaultTextStyle = (): TextStyle => ({
  fontFamily: DEFAULT_FONT,
  fontSizePt: 28,
  color: '#2b2d42',
  bold: false,
  italic: false,
  align: 'center',
  lineHeight: 1.2,
  outlineWidthMm: 0,
  outlineColor: '#ffffff',
  shadow: false,
  shadowColor: 'rgba(0,0,0,0.35)',
  highlight: null
})

export function defaultShapeStyle(kind: ShapeKind): ShapeStyle {
  return isLineKind(kind)
    ? { fill: null, stroke: '#2b2d42', strokeWidthMm: 1.2, dashed: false, opacity: 1 }
    : { fill: '#ffc94a', stroke: null, strokeWidthMm: 1, dashed: false, opacity: 1 }
}

export function newFrameImage(assetId: string): FrameImage {
  return { assetId, zoom: 1, cx: 0.5, cy: 0.5, rotation: 0, flipX: false, flipY: false, filters: defaultFilters() }
}

// ---------- new elements (positions are page fractions) ----------

export function newFrame(size: PageSize): FrameElement {
  const w = 0.5
  const h = (w * size.widthMm * 0.75) / size.heightMm
  return { id: uid(), type: 'frame', x: (1 - w) / 2, y: (1 - h) / 2, w, h, rotation: 0, image: null, style: defaultFrameStyle() }
}

export function newText(size: PageSize, text: string, style: Partial<TextStyle> = {}): TextElement {
  const w = 0.7
  const el: TextElement = { id: uid(), type: 'text', x: (1 - w) / 2, y: 0.42, w, h: 0.1, rotation: 0, text, style: { ...defaultTextStyle(), ...style } }
  el.h = textHeight(el, size)
  el.y = Math.max(0, 0.5 - el.h / 2)
  return el
}

export function newShape(size: PageSize, kind: ShapeKind): ShapeElement {
  const line = isLineKind(kind)
  const wMm = line ? Math.min(size.widthMm, size.heightMm) * 0.45 : Math.min(size.widthMm, size.heightMm) * 0.3
  const hMm = line ? 8 : kind === 'bubble' || kind === 'cloud' ? wMm * 0.75 : wMm
  const w = wMm / size.widthMm
  const h = hMm / size.heightMm
  return { id: uid(), type: 'shape', kind, x: (1 - w) / 2, y: (1 - h) / 2, w, h, rotation: 0, style: defaultShapeStyle(kind) }
}

/** aspect = width / height of the sticker image (1 for emoji and built-ins). */
export function newSticker(size: PageSize, source: StickerSource, aspect = 1): StickerElement {
  const sideMm = Math.min(size.widthMm, size.heightMm) * 0.22
  const wMm = aspect >= 1 ? sideMm : sideMm * aspect
  const hMm = aspect >= 1 ? sideMm / aspect : sideMm
  const w = wMm / size.widthMm
  const h = hMm / size.heightMm
  return { id: uid(), type: 'sticker', source, x: (1 - w) / 2, y: (1 - h) / 2, w, h, rotation: 0, opacity: 1, flipX: false }
}

// ---------- text height ----------

const REF_PX_PER_MM = 4

/** Height (as a page fraction) that a text element needs for its text. */
export function textHeight(el: TextElement, size: PageSize): number {
  const L = layoutText(el.text, el.style, el.w * size.widthMm * REF_PX_PER_MM, REF_PX_PER_MM)
  return L.height / (size.heightMm * REF_PX_PER_MM)
}

/** Make every text box exactly as tall as its text. Returns true if anything changed. */
export function fitTextHeights(pages: Page[], size: PageSize): boolean {
  let changed = false
  for (const p of pages) {
    for (const e of p.elements) {
      if (e.type !== 'text') continue
      const h = textHeight(e, size)
      if (Math.abs(h - e.h) > 1e-4) {
        e.h = h
        changed = true
      }
    }
  }
  return changed
}

// ---------- pages and templates ----------

/** Fresh copy of elements with new ids. */
export function cloneElements(elements: PageElement[]): PageElement[] {
  return elements.map((e) => ({ ...structuredClone(e), id: uid() }))
}

export function pageFromTemplate(t: Template | undefined, background = '#ffffff'): Page {
  return {
    id: uid(),
    background: t?.background ?? background,
    templateId: t?.id,
    elements: cloneElements(t?.elements ?? []).map((e) => (e.type === 'frame' ? { ...e, image: null } : e))
  }
}

/**
 * Replace a page's layout with a template. Photos already on the page move into the
 * new frames in order, and existing text moves into the new text boxes in order.
 * Crops reset because frame shapes change.
 */
export function applyTemplateToPage(page: Page, t: Template): void {
  const photos = page.elements.filter((e): e is FrameElement => e.type === 'frame' && !!e.image).map((e) => e.image!)
  const texts = page.elements.filter((e): e is TextElement => e.type === 'text').map((e) => e.text)
  page.templateId = t.id
  if (t.background) page.background = t.background
  page.elements = cloneElements(t.elements).map((e) => {
    if (e.type === 'frame') {
      const img = photos.shift()
      return { ...e, image: img ? { ...img, zoom: 1, cx: 0.5, cy: 0.5 } : null }
    }
    if (e.type === 'text') {
      const text = texts.shift()
      return text !== undefined ? { ...e, text } : e
    }
    return e
  })
}

export function newBook(title: string, pageSize: PageSize, firstTemplate?: Template): Book {
  const now = new Date().toISOString()
  const book: Book = {
    version: 1,
    id: uid(),
    title,
    pageSize,
    pages: [pageFromTemplate(firstTemplate)],
    assets: [],
    createdAt: now,
    updatedAt: now
  }
  fitTextHeights(book.pages, pageSize)
  return book
}

export const assetUrl = (a: Pick<Asset, 'file'>): string => `imecon://img/${encodeURIComponent(a.file)}`
export const libraryStickerUrl = (file: string): string => `imecon://sticker/${encodeURIComponent(file)}`
