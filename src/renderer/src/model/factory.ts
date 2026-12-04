import type { Asset, Book, FrameElement, FrameImage, FrameStyle, ImageFilters, Page, PageSize, PageSizePreset, Template } from '@shared/types'

export const uid = (): string => crypto.randomUUID()

export const PAGE_PRESETS: Record<Exclude<PageSizePreset, 'custom'>, { label: string; widthMm: number; heightMm: number }> = {
  square: { label: 'Square', widthMm: 210, heightMm: 210 },
  'a4-portrait': { label: 'A4 Portrait', widthMm: 210, heightMm: 297 },
  'a4-landscape': { label: 'A4 Landscape', widthMm: 297, heightMm: 210 }
}

export function pageSizeLabel(size: PageSize): string {
  const name = size.preset === 'custom' ? 'Custom' : PAGE_PRESETS[size.preset].label
  return `${name} · ${size.widthMm} × ${size.heightMm} mm`
}

export const defaultFilters = (): ImageFilters => ({ grayscale: false, sepia: false, brightness: 0, contrast: 0 })

export const defaultStyle = (): FrameStyle => ({ borderWidthMm: 0, borderColor: '#ffffff', radiusMm: 0, shadow: false })

export function newFrameImage(assetId: string): FrameImage {
  return { assetId, zoom: 1, cx: 0.5, cy: 0.5, rotation: 0, flipX: false, flipY: false, filters: defaultFilters() }
}

export function pageFromTemplate(t: Template | undefined, background = '#ffffff'): Page {
  return {
    id: uid(),
    background,
    templateId: t?.id,
    elements: (t?.elements ?? []).map((e) => ({ ...structuredClone(e), id: uid(), image: null }))
  }
}

/**
 * Replace a page's layout with a template, carrying the existing photos
 * over to the new frames in order. Crops reset because frame shapes change.
 */
export function applyTemplateToPage(page: Page, t: Template): void {
  const photos = page.elements.filter((e): e is FrameElement => e.type === 'frame' && !!e.image).map((e) => e.image!)
  page.templateId = t.id
  page.elements = t.elements.map((e) => {
    const img = photos.shift()
    return {
      ...structuredClone(e),
      id: uid(),
      image: img ? { ...img, zoom: 1, cx: 0.5, cy: 0.5 } : null
    }
  })
}

export function newBook(title: string, pageSize: PageSize, firstTemplate?: Template): Book {
  const now = new Date().toISOString()
  return {
    version: 1,
    id: uid(),
    title,
    pageSize,
    pages: [pageFromTemplate(firstTemplate)],
    assets: [],
    createdAt: now,
    updatedAt: now
  }
}

export const assetUrl = (a: Pick<Asset, 'file'>): string => `imecon://img/${encodeURIComponent(a.file)}`
