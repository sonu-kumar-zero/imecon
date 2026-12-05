// Actions that talk to the main process: files, dialogs, imports, templates and stickers.
import type { StoreApi } from 'zustand'
import type { Asset, Book, ImportedFile, LibrarySticker, PageElement, PageSize, StickerSource, Template } from '@shared/types'
import { assetUrl, newBook, newSticker, presetSize, uid } from '@/model/factory'
import { measureImage } from '@/model/images'
import { renderPage } from '@/model/render'
import { exportImages, exportPdf, safeName, type ImageOptions, type PdfOptions, type Progress } from '@/model/export'
import { DEFAULT_FIRST_TEMPLATE, DEFAULT_PAGE_TEMPLATE } from '@/model/templates'
import { useApp } from './app'
import { bookStore, templateStore, type DocStore } from './docStore'
import { findTemplate, useLibrary } from './library'

const api = window.imecon
const book = (): DocStore => bookStore.getState()

// ---------- books ----------

/** Ask before throwing away unsaved work. */
export async function canLeaveBook(): Promise<boolean> {
  return !book().dirty || api.confirmDiscard()
}

export async function goHome(): Promise<void> {
  if (!(await canLeaveBook())) return
  book().reset()
  api.setDirty(false)
  useApp.getState().go('home')
}

export async function createBook(title: string, size: PageSize): Promise<void> {
  if (!(await canLeaveBook())) return
  await api.newSession()
  const { template, assets } = await prepareTemplate(findTemplate(DEFAULT_FIRST_TEMPLATE), 'book')
  const b = newBook(title, size, template)
  b.assets.push(...assets)
  book().load(b, null, true)
  useApp.getState().go('editor')
}

export async function openBook(path?: string): Promise<void> {
  if (!(await canLeaveBook())) return
  const res = await api.openBook(path)
  if (!res) return
  book().load(res.book, res.path)
  useApp.getState().go('editor')
}

export async function saveBook(saveAs = false): Promise<boolean> {
  const s = book()
  if (!s.book) return false
  let cover: string | null = null
  try {
    cover = (await renderPage(s.book, s.book.pages[0], 640)).toDataURL('image/png')
  } catch (err) {
    console.warn('cover render failed', err)
  }
  const path = await api.saveBook({ book: s.book, cover, path: s.filePath, saveAs })
  if (!path) return false
  // Only clear "unsaved" if nothing changed while the save was running.
  if (book().book === s.book) book().markSaved(path)
  else bookStore.setState({ filePath: path })
  return true
}

// ---------- photos ----------

async function toAssets(files: ImportedFile[], kind: Asset['kind'] = 'photo'): Promise<Asset[]> {
  const out: Asset[] = []
  for (const f of files) {
    try {
      const { width, height } = await measureImage(assetUrl(f))
      out.push({ id: uid(), file: f.file, name: f.name, width, height, kind })
    } catch (err) {
      console.warn('skipping unreadable image', f.name, err)
    }
  }
  return out
}

/** Import from a file dialog, or from paths (e.g. files dragged in from the computer). */
export async function importFiles(paths?: string[]): Promise<Asset[]> {
  const assets = await toAssets(await api.importFiles(paths))
  if (assets.length) book().addAssets(assets)
  return assets
}

export async function importFolder(): Promise<Asset[]> {
  const assets = await toAssets(await api.importFolder())
  if (assets.length) book().addAssets(assets)
  return assets
}

/** Paths of files dragged in from the computer. */
export function droppedPaths(e: React.DragEvent): string[] {
  return Array.from(e.dataTransfer.files)
    .map((f) => api.pathForFile(f))
    .filter(Boolean)
}

export const ASSET_MIME = 'application/x-imecon-asset'
export const isAssetDrag = (e: React.DragEvent): boolean => e.dataTransfer.types.includes(ASSET_MIME)
export const isFileDrag = (e: React.DragEvent): boolean => e.dataTransfer.types.includes('Files')

// ---------- stickers ----------

/**
 * Make library stickers usable in a book: copy them into the book (once) and point
 * the elements at the copies, so the book file stays complete on its own.
 */
async function libraryToBook(elements: PageElement[]): Promise<{ elements: PageElement[]; assets: Asset[] }> {
  const existing = book().book?.assets ?? []
  const ids = [
    ...new Set(elements.flatMap((e) => (e.type === 'sticker' && e.source.kind === 'library' ? [e.source.stickerId] : [])))
  ].filter((id) => !existing.some((a) => a.stickerId === id))
  const files = ids.length ? await api.stickersToBook(ids) : {}
  const lib = useLibrary.getState().stickers
  const assets: Asset[] = Object.entries(files).map(([stickerId, file]) => {
    const s = lib.find((x) => x.id === stickerId)
    return { id: uid(), file, name: s?.name ?? 'Sticker', width: s?.width ?? 1, height: s?.height ?? 1, kind: 'sticker', stickerId }
  })
  const all = [...existing, ...assets]
  const out = elements
    .map((e) => {
      if (e.type !== 'sticker' || e.source.kind !== 'library') return e
      const stickerId = e.source.stickerId
      const a = all.find((x) => x.stickerId === stickerId)
      return a ? { ...e, source: { kind: 'asset' as const, assetId: a.id } } : null
    })
    .filter((e): e is PageElement => e !== null)
  return { elements: out, assets }
}

async function prepareTemplate(t: Template | undefined, mode: 'book' | 'template'): Promise<{ template: Template | undefined; assets: Asset[] }> {
  if (!t || mode === 'template') return { template: t, assets: [] }
  const { elements, assets } = await libraryToBook(t.elements)
  return { template: { ...t, elements }, assets }
}

export async function applyTemplate(store: StoreApi<DocStore>, t: Template): Promise<void> {
  const { template, assets } = await prepareTemplate(t, store.getState().mode)
  if (template) store.getState().applyTemplate(template, assets)
}

/** Add a page after the current one, using the current page's layout. */
export async function addPage(store: StoreApi<DocStore>): Promise<void> {
  const s = store.getState()
  const cur = s.book?.pages.find((p) => p.id === s.currentPageId)
  const t = findTemplate(cur?.templateId) ?? findTemplate(DEFAULT_PAGE_TEMPLATE)
  const { template, assets } = await prepareTemplate(t, s.mode)
  store.getState().addPage(template, assets)
}

/** Add a sticker to the current page, centered on `at` (page fractions) if given. */
export async function addSticker(
  store: StoreApi<DocStore>,
  source: StickerSource,
  aspect = 1,
  at?: { x: number; y: number }
): Promise<void> {
  const s = store.getState()
  if (!s.book) return
  const el = newSticker(s.book.pageSize, source, aspect)
  if (at) {
    el.x = Math.min(1 - el.w, Math.max(0, at.x - el.w / 2))
    el.y = Math.min(1 - el.h, Math.max(0, at.y - el.h / 2))
  }
  if (s.mode === 'template' || source.kind !== 'library') return s.addElement(el)
  const { elements, assets } = await libraryToBook([el])
  if (elements[0]) store.getState().addElement(elements[0], assets)
}

export const STICKER_MIME = 'application/x-imecon-sticker'
export const isStickerDrag = (e: React.DragEvent): boolean => e.dataTransfer.types.includes(STICKER_MIME)

export async function importStickers(paths?: string[]): Promise<LibrarySticker[]> {
  const added = await api.stickersImport(paths)
  await useLibrary.getState().refresh()
  return added
}

export async function deleteLibrarySticker(id: string): Promise<void> {
  await api.stickerDelete(id)
  await useLibrary.getState().refresh()
}

// ---------- templates ----------

/** Turn page elements into template elements: empty frames, library stickers. */
async function toTemplateElements(elements: PageElement[], assets: Asset[]): Promise<PageElement[]> {
  const out: PageElement[] = []
  for (const e of elements) {
    if (e.type === 'frame') out.push({ ...structuredClone(e), image: null })
    else if (e.type === 'sticker' && e.source.kind === 'asset') {
      const assetId = e.source.assetId
      const a = assets.find((x) => x.id === assetId)
      if (!a) continue
      let stickerId = a.stickerId
      if (!stickerId || !useLibrary.getState().stickers.some((s) => s.id === stickerId)) {
        stickerId = (await api.bookImageToLibrary(a.file, a.name))?.id
      }
      if (stickerId) out.push({ ...structuredClone(e), source: { kind: 'library', stickerId } })
    } else out.push(structuredClone(e))
  }
  return out
}

/** "Save page as template" in the book editor. */
export async function savePageAsTemplate(name: string): Promise<void> {
  const s = book()
  const page = s.book?.pages.find((p) => p.id === s.currentPageId)
  if (!s.book || !page) return
  const t: Template = {
    id: uid(),
    name,
    builtIn: false,
    background: page.background,
    elements: (await toTemplateElements(page.elements, s.book.assets)).map((e) => ({ ...e, id: uid() }))
  }
  await api.templateSave(t)
  await useLibrary.getState().refresh()
}

function templateToDoc(t: Template, size: PageSize): Book {
  const now = new Date().toISOString()
  return {
    version: 1,
    id: t.id,
    title: t.name,
    pageSize: size,
    pages: [{ id: 'template-page', background: t.background ?? '#ffffff', templateId: t.id, elements: structuredClone(t.elements) }],
    assets: [],
    createdAt: now,
    updatedAt: now
  }
}

/** Ask before throwing away unsaved template edits. */
export function canLeaveTemplate(): boolean {
  return !templateStore.getState().dirty || confirm('This template has unsaved changes. Discard them?')
}

export async function openTemplatesScreen(from: 'home' | 'editor'): Promise<void> {
  await useLibrary.getState().refresh()
  useApp.setState({ templatesReturn: from })
  const size = from === 'editor' ? book().book?.pageSize : undefined
  editTemplate(STARTER_FIRST(), size)
  useApp.getState().go('templates')
}

const STARTER_FIRST = (): Template => useLibrary.getState().templates[0] ?? findTemplate('starter-cover')!

export function leaveTemplatesScreen(): void {
  if (!canLeaveTemplate()) return
  templateStore.getState().reset()
  useApp.getState().go(useApp.getState().templatesReturn === 'editor' && book().book ? 'editor' : 'home')
}

/** Open a template (or a new blank one) in the template editor. */
export function editTemplate(t: Template | null, size?: PageSize): void {
  const s = templateStore.getState()
  const keepSize = size ?? s.book?.pageSize ?? presetSize('square')
  const tpl: Template = t ?? { id: uid(), name: 'My new template', builtIn: false, background: '#ffffff', elements: [] }
  s.load(templateToDoc(tpl, keepSize), null, !t)
  useApp.setState({ templateBase: t ? { id: t.id, builtIn: t.builtIn } : null })
}

export function setTemplatePreviewSize(size: PageSize): void {
  const s = templateStore.getState()
  if (!s.book) return
  const b = structuredClone(s.book)
  b.pageSize = size
  templateStore.setState({ book: b })
  s.refitText()
}

/** A copy of a built-in gets "(my copy)" unless the user renamed it; Duplicate adds "(copy)". */
function templateName(title: string, base: { id: string; builtIn: boolean } | null, copy: boolean): string {
  const name = title.trim() || 'Untitled template'
  if (!copy || !base) return name
  if (base.builtIn) return name === findTemplate(base.id)?.name ? `${name} (my copy)` : name
  return `${name} (copy)`
}

/** Save the open template. Built-in templates (or asCopy) are saved as a new template. */
export async function saveTemplate(asCopy = false): Promise<void> {
  const s = templateStore.getState()
  const page = s.book?.pages[0]
  if (!s.book || !page) return
  const base = useApp.getState().templateBase
  const copy = asCopy || !base || base.builtIn
  const t: Template = {
    id: copy && base ? uid() : s.book.id,
    name: templateName(s.book.title, base, copy),
    builtIn: false,
    background: page.background,
    elements: await toTemplateElements(page.elements, s.book.assets)
  }
  await api.templateSave(t)
  await useLibrary.getState().refresh()
  editTemplate(t, s.book.pageSize)
}

export async function deleteTemplate(id: string): Promise<void> {
  await api.templateDelete(id)
  await useLibrary.getState().refresh()
  templateStore.setState({ dirty: false })
  editTemplate(STARTER_FIRST())
}

// ---------- export ----------

/** Export the open book as a PDF. Returns the saved path, or null if cancelled. */
export async function exportBookPdf(opts: PdfOptions, onProgress: Progress): Promise<string | null> {
  const b = book().book
  if (!b) return null
  const path = await api.exportChoosePdf(safeName(b.title))
  if (!path) return null
  const bytes = await exportPdf(b, opts, onProgress)
  return api.exportWrite(path, bytes)
}

/** Export pages as images into a folder. Returns the folder's first file, or null if cancelled. */
export async function exportBookImages(opts: ImageOptions, onProgress: Progress): Promise<string | null> {
  const b = book().book
  if (!b) return null
  const folder = await api.exportChooseFolder()
  if (!folder) return null
  let first: string | null = null
  await exportImages(b, opts, async (f) => {
    const written = await api.exportWrite(f.name, f.bytes, folder)
    first ??= written
  }, onProgress)
  return first
}
