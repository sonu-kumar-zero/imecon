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
  /** 'sticker' assets are copies of library stickers and are hidden from the photo library. */
  kind?: 'photo' | 'sticker'
  /** For sticker assets: the app-wide library sticker this was copied from. */
  stickerId?: string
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

/** Position and size as fractions of the page; rotation in degrees around the top-left corner. */
export interface Box {
  id: string
  x: number
  y: number
  w: number
  h: number
  rotation: number
}

export interface FrameElement extends Box {
  type: 'frame'
  image: FrameImage | null
  style: FrameStyle
}

export type TextAlign = 'left' | 'center' | 'right'

export interface TextStyle {
  fontFamily: string
  fontSizePt: number
  color: string
  bold: boolean
  italic: boolean
  align: TextAlign
  /** Multiple of the font size. */
  lineHeight: number
  outlineWidthMm: number
  outlineColor: string
  shadow: boolean
  shadowColor: string
  /** Colour behind the text box, or null for none. */
  highlight: string | null
}

export interface TextElement extends Box {
  type: 'text'
  text: string
  style: TextStyle
}

export type ShapeKind =
  | 'rect'
  | 'roundRect'
  | 'ellipse'
  | 'triangle'
  | 'star'
  | 'heart'
  | 'bubble'
  | 'cloud'
  | 'line'
  | 'arrow'
  | 'doubleArrow'

export interface ShapeStyle {
  fill: string | null
  stroke: string | null
  strokeWidthMm: number
  dashed: boolean
  opacity: number
}

export interface ShapeElement extends Box {
  type: 'shape'
  kind: ShapeKind
  style: ShapeStyle
}

export type StickerSource =
  | { kind: 'builtin'; id: string }
  | { kind: 'emoji'; char: string }
  /** An image inside this book (a copied library sticker). Used in books. */
  | { kind: 'asset'; assetId: string }
  /** A sticker in the app-wide library. Used in templates. */
  | { kind: 'library'; stickerId: string }

export interface StickerElement extends Box {
  type: 'sticker'
  source: StickerSource
  opacity: number
  flipX: boolean
}

export type PageElement = FrameElement | TextElement | ShapeElement | StickerElement
export type ElementType = PageElement['type']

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

/** Template elements are page elements whose frames are always empty. */
export type TemplateElement = PageElement

export interface Template {
  id: string
  name: string
  builtIn: boolean
  /** Page background the template sets, if any. */
  background?: string
  elements: TemplateElement[]
  updatedAt?: string
}

/** A sticker in the app-wide library (stored in the app's data folder). */
export interface LibrarySticker {
  id: string
  file: string
  name: string
  width: number
  height: number
}

export interface SystemFont {
  family: string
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

  templatesList(): Promise<Template[]>
  templateSave(t: Template): Promise<void>
  templateDelete(id: string): Promise<void>

  stickersList(): Promise<LibrarySticker[]>
  /** Import PNG stickers from a file dialog, or from the given paths. */
  stickersImport(paths?: string[]): Promise<LibrarySticker[]>
  stickerDelete(id: string): Promise<void>
  /** Copy library stickers into the open book's images; returns the new file name for each. */
  stickersToBook(ids: string[]): Promise<Record<string, string>>
  /** Copy a book image into the library (used by "save page as template"). */
  bookImageToLibrary(file: string, name: string): Promise<LibrarySticker | null>

  /** Ask where to save a PDF. */
  exportChoosePdf(defaultName: string): Promise<string | null>
  /** Ask for a folder to export page images into. */
  exportChooseFolder(): Promise<string | null>
  /** Write an exported file (a full path, or a file name inside `folder`). */
  exportWrite(path: string, bytes: Uint8Array, folder?: string): Promise<string>
  showInFolder(path: string): void

  /** A .imecon file the app was started with (double-clicked), once. */
  takeStartupFile(): Promise<string | null>
  /** Called when a .imecon file is opened while the app is running. Returns an unsubscribe function. */
  onOpenFile(cb: (path: string) => void): () => void
}

export const IMAGE_EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp', 'gif', 'bmp', 'avif']
export const STICKER_EXTENSIONS = ['png']
export const BOOK_EXTENSION = 'imecon'
