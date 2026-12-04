// Actions that talk to the main process: files, dialogs and imports.
import type { Asset, ImportedFile, PageSize } from '@shared/types'
import { assetUrl, uid } from '@/model/factory'
import { measureImage } from '@/model/images'
import { renderPage } from '@/model/render'
import { useBook } from './bookStore'

const api = window.imecon

/** Ask before throwing away unsaved work. */
async function canLeave(): Promise<boolean> {
  return !useBook.getState().dirty || api.confirmDiscard()
}

export async function goHome(): Promise<void> {
  if (!(await canLeave())) return
  useBook.getState().goHome()
  api.setDirty(false)
}

export async function createBook(title: string, size: PageSize): Promise<void> {
  if (!(await canLeave())) return
  await api.newSession()
  useBook.getState().startNewBook(title, size)
}

export async function openBook(path?: string): Promise<void> {
  if (!(await canLeave())) return
  const res = await api.openBook(path)
  if (res) useBook.getState().loadBook(res.book, res.path)
}

export async function saveBook(saveAs = false): Promise<boolean> {
  const s = useBook.getState()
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
  if (useBook.getState().book === s.book) useBook.getState().markSaved(path)
  else useBook.setState({ filePath: path })
  return true
}

async function toAssets(files: ImportedFile[]): Promise<Asset[]> {
  const out: Asset[] = []
  for (const f of files) {
    try {
      const { width, height } = await measureImage(assetUrl(f))
      out.push({ id: uid(), file: f.file, name: f.name, width, height })
    } catch (err) {
      console.warn('skipping unreadable image', f.name, err)
    }
  }
  if (out.length) useBook.getState().addAssets(out)
  return out
}

/** Import from a file dialog, or from paths (e.g. files dragged in from the computer). */
export async function importFiles(paths?: string[]): Promise<Asset[]> {
  return toAssets(await api.importFiles(paths))
}

export async function importFolder(): Promise<Asset[]> {
  return toAssets(await api.importFolder())
}

/** Paths of image files dragged in from the computer. */
export function droppedPaths(e: React.DragEvent): string[] {
  return Array.from(e.dataTransfer.files)
    .map((f) => api.pathForFile(f))
    .filter(Boolean)
}

export const ASSET_MIME = 'application/x-imecon-asset'

export function isAssetDrag(e: React.DragEvent): boolean {
  return e.dataTransfer.types.includes(ASSET_MIME)
}

export function isFileDrag(e: React.DragEvent): boolean {
  return e.dataTransfer.types.includes('Files')
}
