import type { FrameElement, FrameStyle, StickerElement, Template, TemplateElement, TextElement, TextStyle } from '@shared/types'
import { defaultFrameStyle, defaultTextStyle } from './factory'

const M = 0.06 // page margin
const G = 0.025 // gap between frames

function frame(x: number, y: number, w: number, h: number, extra: Partial<FrameElement> = {}, style: Partial<FrameStyle> = {}): FrameElement {
  return { id: '', type: 'frame', x, y, w, h, rotation: 0, image: null, ...extra, style: { ...defaultFrameStyle(), ...style } }
}

/** Text height is recalculated for the real page size when the template is used. */
function text(x: number, y: number, w: number, value: string, style: Partial<TextStyle>): TextElement {
  return { id: '', type: 'text', x, y, w, h: 0.1, rotation: 0, text: value, style: { ...defaultTextStyle(), ...style } }
}

function sticker(id: string, x: number, y: number, size: number, rotation = 0): StickerElement {
  return { id: '', type: 'sticker', source: { kind: 'builtin', id }, x, y, w: size, h: size, rotation, opacity: 1, flipX: false }
}

/** cols × rows grid inside the page margins. */
function grid(cols: number, rows: number): TemplateElement[] {
  const w = (1 - 2 * M - (cols - 1) * G) / cols
  const h = (1 - 2 * M - (rows - 1) * G) / rows
  const out: TemplateElement[] = []
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) out.push(frame(M + c * (w + G), M + r * (h + G), w, h))
  }
  return out
}

const half = (1 - 2 * M - G) / 2
const polaroid: Partial<FrameStyle> = { borderWidthMm: 3, borderColor: '#ffffff', shadow: true }

const STARTERS: Template[] = [
  { id: 'starter-blank', name: 'Blank', builtIn: true, elements: [] },
  { id: 'starter-full', name: 'Full page', builtIn: true, elements: [frame(0, 0, 1, 1)] },
  { id: 'starter-single', name: 'Single photo', builtIn: true, elements: [frame(M, M, 1 - 2 * M, 1 - 2 * M)] },
  {
    id: 'starter-cover',
    name: 'Cover',
    builtIn: true,
    elements: [
      frame(0.14, 0.1, 0.72, 0.6, {}, { ...polaroid, borderWidthMm: 4, radiusMm: 2 }),
      text(0.1, 0.76, 0.8, 'My picture book', { fontFamily: 'Baloo 2', fontSizePt: 40, bold: true })
    ]
  },
  {
    id: 'starter-title',
    name: 'Title page',
    builtIn: true,
    background: '#fff8f0',
    elements: [
      sticker('sparkle', 0.1, 0.1, 0.14, -10),
      sticker('star', 0.76, 0.14, 0.12, 12),
      text(0.1, 0.3, 0.8, 'Our Adventure', { fontFamily: 'Pacifico', fontSizePt: 48, color: '#ff6b57' }),
      text(0.15, 0.52, 0.7, 'A story in pictures', { fontFamily: 'Patrick Hand', fontSizePt: 24, color: '#7a7d93' }),
      frame(0.32, 0.64, 0.36, 0.26, { rotation: -3 }, polaroid),
      sticker('heart', 0.72, 0.8, 0.1, 15)
    ]
  },
  {
    id: 'starter-photo-caption',
    name: 'Photo with caption',
    builtIn: true,
    elements: [
      frame(M, M, 1 - 2 * M, 0.72),
      text(M, 0.82, 1 - 2 * M, 'Write a caption here', { fontFamily: 'Caveat', fontSizePt: 26 })
    ]
  },
  {
    id: 'starter-two-side',
    name: 'Two side by side',
    builtIn: true,
    elements: [frame(M, M, half, 1 - 2 * M), frame(M + half + G, M, half, 1 - 2 * M)]
  },
  {
    id: 'starter-two-stacked',
    name: 'Two stacked',
    builtIn: true,
    elements: [frame(M, M, 1 - 2 * M, half), frame(M, M + half + G, 1 - 2 * M, half)]
  },
  {
    id: 'starter-feature',
    name: 'One big, two small',
    builtIn: true,
    elements: (() => {
      const bigW = (1 - 2 * M - G) * 0.62
      const smallW = 1 - 2 * M - G - bigW
      return [
        frame(M, M, bigW, 1 - 2 * M),
        frame(M + bigW + G, M, smallW, half),
        frame(M + bigW + G, M + half + G, smallW, half)
      ]
    })()
  },
  { id: 'starter-three-cols', name: 'Three columns', builtIn: true, elements: grid(3, 1) },
  { id: 'starter-grid-4', name: 'Grid of four', builtIn: true, elements: grid(2, 2) },
  { id: 'starter-grid-6', name: 'Grid of six', builtIn: true, elements: grid(3, 2) },
  {
    id: 'starter-collage',
    name: 'Scrapbook collage',
    builtIn: true,
    elements: [
      frame(0.08, 0.08, 0.42, 0.36, { rotation: -6 }, polaroid),
      frame(0.52, 0.1, 0.4, 0.34, { rotation: 5 }, polaroid),
      frame(0.3, 0.36, 0.42, 0.3, { rotation: -2 }, polaroid),
      frame(0.07, 0.6, 0.4, 0.32, { rotation: 4 }, polaroid),
      frame(0.53, 0.6, 0.4, 0.32, { rotation: -5 }, polaroid)
    ]
  }
]

/** Built-in templates; element ids are stable so the definitions never change between runs. */
export const STARTER_TEMPLATES: Template[] = STARTERS.map((t) => ({
  ...t,
  elements: t.elements.map((e, i): TemplateElement => ({ ...e, id: `${t.id}-${i}` }))
}))

export const DEFAULT_FIRST_TEMPLATE = 'starter-cover'
export const DEFAULT_PAGE_TEMPLATE = 'starter-single'


