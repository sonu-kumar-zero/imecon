// Ready-made books: the list shown on Home and in the gallery, starting a book from one,
// and publishing the open book as one.
import { create } from 'zustand'
import type { Book, PackInfo, PackMeta, PageSize, PublishRequest } from '@shared/types'
import { PACK_EXTENSION } from '@shared/types'
import { fitTextHeights, uid } from '@/model/factory'
import { renderPage } from '@/model/render'
import { useApp } from './app'
import { bookStore } from './docStore'
import { canLeaveBook, openBook } from './io'

const api = window.imecon

interface PacksState {
  packs: PackInfo[]
  loaded: boolean
  refresh(): Promise<void>
}

export const usePacks = create<PacksState>()((set) => ({
  packs: [],
  loaded: false,
  refresh: async () => {
    const packs = await api.packsList()
    // Bundled first, then the user's own; by name within each.
    packs.sort((a, b) => (a.source === b.source ? a.name.localeCompare(b.name) : a.source === 'bundled' ? -1 : 1))
    set({ packs, loaded: true })
  }
}))

/** Show a ready-made book's preview window (on top of whatever screen is open). */
export function showPack(id: string | null): void {
  useApp.setState({ packId: id })
}

/** Start a new, unsaved book from a ready-made book. */
export async function startFromPack(info: PackInfo, title: string, size: PageSize): Promise<boolean> {
  if (!(await canLeaveBook())) return false
  const design = await api.packStart(info.id)
  if (!design) return false
  const now = new Date().toISOString()
  const b: Book = {
    ...design,
    id: uid(),
    title,
    pageSize: size,
    createdAt: now,
    updatedAt: now,
    fromPack: { id: info.id, name: info.name },
    publishedPackId: undefined
  }
  fitTextHeights(b.pages, b.pageSize)
  bookStore.getState().load(b, null, true)
  showPack(null)
  useApp.getState().go('editor')
  return true
}

export async function importPacks(paths?: string[]): Promise<PackInfo[]> {
  const added = await api.packImport(paths)
  await usePacks.getState().refresh()
  return added
}

export async function removePack(id: string): Promise<void> {
  await api.packRemove(id)
  await usePacks.getState().refresh()
}

/** Open a file handed to the app (double-clicked): a book opens, a ready-made book is imported and shown. */
export async function openPath(path: string): Promise<void> {
  if (!path.toLowerCase().endsWith(`.${PACK_EXTENSION}`)) return openBook(path)
  const [info] = await importPacks([path])
  if (info) showPack(info.id)
}

// ---------- publishing ----------

/** Longest side of the preview pictures, in px. */
const PREVIEW_PX = 1100

export type PublishFields = Pick<PackMeta, 'name' | 'category' | 'description' | 'author' | 'priceLabel'>

/** Make a pack from a book: preview pictures with its photos, and a design with empty frames. */
export async function buildPack(
  b: Book,
  id: string,
  fields: PublishFields,
  onProgress?: (done: number, total: number) => void
): Promise<PublishRequest> {
  const { widthMm, heightMm } = b.pageSize
  const widthPx = widthMm >= heightMm ? PREVIEW_PX : (PREVIEW_PX * widthMm) / heightMm
  const previews: string[] = []
  for (let i = 0; i < b.pages.length; i++) {
    onProgress?.(i, b.pages.length)
    const c = await renderPage(b, b.pages[i], widthPx, { maxSource: 2400 })
    previews.push(c.toDataURL('image/jpeg', 0.85))
  }
  onProgress?.(b.pages.length, b.pages.length)

  const pages = structuredClone(b.pages)
  let photoCount = 0
  for (const p of pages) {
    for (const e of p.elements) {
      if (e.type === 'frame') {
        e.image = null
        photoCount++
      }
    }
  }
  // Keep only images the design itself shows (stickers); photos never leave the book.
  const used = new Set(pages.flatMap((p) => p.elements.flatMap((e) => (e.type === 'sticker' && e.source.kind === 'asset' ? [e.source.assetId] : []))))
  const now = new Date().toISOString()
  const design: Book = {
    version: 1,
    id,
    title: fields.name,
    pageSize: b.pageSize,
    pages,
    assets: b.assets.filter((a) => used.has(a.id)),
    createdAt: b.createdAt,
    updatedAt: now
  }
  const meta: PackMeta = {
    format: 1,
    id,
    ...fields,
    pageSize: b.pageSize,
    pageCount: pages.length,
    photoCount,
    updatedAt: now
  }
  return { meta, book: design, previews }
}

/** Publish the open book. Returns the pack file's path, or null if cancelled. */
export async function publishOpenBook(
  fields: PublishFields,
  update: boolean,
  onProgress: (done: number, total: number) => void
): Promise<string | null> {
  const b = bookStore.getState().book
  if (!b || b.fromPack) return null
  const id = update && b.publishedPackId ? b.publishedPackId : uid()
  const path = await api.packPublish(await buildPack(b, id, fields, onProgress))
  if (!path) return null
  // Remember the pack, so publishing again can update it. Not an undo step.
  const cur = bookStore.getState().book
  if (cur && cur.publishedPackId !== id) bookStore.setState({ book: { ...cur, publishedPackId: id }, dirty: true })
  await usePacks.getState().refresh()
  return path
}
