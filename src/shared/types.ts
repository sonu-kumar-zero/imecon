// Data model shared by the main process and the renderer.
// All element geometry (x, y, w, h) is stored as fractions (0..1) of the page,
// so the same layout works on any page size and templates are size-independent.

export type PageSizePreset = 'square' | 'a4-portrait' | 'a4-landscape' | 'custom'

export interface PageSize {
  preset: PageSizePreset
  widthMm: number
  heightMm: number
}

/** An image in the book's library. The file lives in the book's images/ folder. */
export interface Asset {
  id: string
  file: string
  name: string
  width: number
  height: number
}

/** CSS-filter semantics so the editor, thumbnails and exports all match. */
export interface ImageFilters {
  grayscale: boolean
  sepia: boolean
  /** -1..1, 0 = unchanged */
  brightness: number
  /** -1..1, 0 = unchanged */
  contrast: number
}

export type QuarterTurn = 0 | 90 | 180 | 270

export interface FrameImage {
  assetId: string
  /** 1 = image just covers the frame; larger values zoom in. */
  zoom: number
  /** Center of the visible area, as a fraction (0..1) of the displayed image. */
  cx: number
  cy: number
  rotation: QuarterTurn
  flipX: boolean
  flipY: boolean
  filters: ImageFilters
}

export interface FrameStyle {
  borderWidthMm: number
  borderColor: string
  radiusMm: number
  shadow: boolean
}

export interface FrameElement {
  id: string
  type: 'frame'
  x: number
  y: number
  w: number
  h: number
  /** Rotation of the frame itself, in degrees. */
  rotation: number
  image: FrameImage | null
  style: FrameStyle
}

// Stage 2 adds text and shape elements to this union.
export type PageElement = FrameElement

export interface Page {
  id: string
  background: string
  /** Template last applied to this page, used when adding a page after it. */
  templateId?: string
  elements: PageElement[]
}

export interface Book {
  version: 1
  id: string
  title: string
  pageSize: PageSize
  pages: Page[]
  assets: Asset[]
  createdAt: string
  updatedAt: string
}

export type TemplateElement = Omit<FrameElement, 'id' | 'image'>

export interface Template {
  id: string
  name: string
  builtIn: boolean
  elements: TemplateElement[]
}

export interface RecentBook {
  path: string
  title: string
  pageCount: number
  openedAt: string
  /** Small JPEG data URL of the first page, if one was saved. */
  cover?: string
}

export interface ImportedFile {
  file: string
  name: string
}

export interface OpenResult {
  path: string
  book: Book
}

export interface SaveRequest {
  book: Book
  /** PNG data URL of the first page. */
  cover: string | null
  path: string | null
  saveAs: boolean
}

/** API exposed to the renderer as window.imecon by the preload script. */
export interface ImeconApi {
  platform: string
  recentList(): Promise<RecentBook[]>
  recentRemove(path: string): Promise<void>
  newSession(): Promise<void>
  openBook(path?: string): Promise<OpenResult | null>
  saveBook(req: SaveRequest): Promise<string | null>
  importFiles(paths?: string[]): Promise<ImportedFile[]>
  importFolder(): Promise<ImportedFile[]>
  pathForFile(file: File): string
  setDirty(dirty: boolean): void
  confirmDiscard(): Promise<boolean>
}

export const IMAGE_EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp', 'gif', 'bmp', 'avif']
export const BOOK_EXTENSION = 'imecon'
