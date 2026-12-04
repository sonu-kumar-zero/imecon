import { create } from 'zustand'
import type { Asset, Book, FrameElement, FrameImage, FrameStyle, Page, PageSize } from '@shared/types'
import { applyTemplateToPage, newBook, newFrameImage, pageFromTemplate, uid } from '@/model/factory'
import { DEFAULT_FIRST_TEMPLATE, DEFAULT_PAGE_TEMPLATE, findTemplate } from '@/model/templates'

const HISTORY_LIMIT = 100
/** Edits with the same key this close together become one undo step (e.g. dragging a slider). */
const COALESCE_MS = 700

type Screen = 'home' | 'editor'

interface State {
  screen: Screen
  book: Book | null
  filePath: string | null
  dirty: boolean
  past: Book[]
  future: Book[]
  lastKey: string | null
  lastTime: number
  currentPageId: string | null
  selectedId: string | null
  /** Frame whose photo is being panned/zoomed. */
  cropId: string | null
}

interface Actions {
  goHome(): void
  startNewBook(title: string, size: PageSize): void
  loadBook(book: Book, path: string): void
  markSaved(path: string): void
  undo(): void
  redo(): void

  setTitle(title: string): void
  addAssets(assets: Asset[]): void
  removeAsset(id: string): void

  selectPage(id: string): void
  addPage(): void
  duplicatePage(id: string): void
  deletePage(id: string): void
  movePage(from: number, to: number): void
  applyTemplate(templateId: string): void
  setBackground(color: string): void

  select(id: string | null): void
  setCrop(id: string | null): void
  updateFrame(id: string, patch: Partial<Omit<FrameElement, 'image' | 'style'>>, key?: string): void
  updateStyle(id: string, patch: Partial<FrameStyle>, key?: string): void
  updateImage(id: string, patch: Partial<FrameImage>, key?: string): void
  placeAsset(frameId: string, assetId: string): void
  addFrameWithAsset(assetId: string, x: number, y: number): void
  removeImage(id: string): void
  deleteElement(id: string): void
  reorderElement(id: string, where: 'front' | 'back'): void
}

export type BookStore = State & Actions

const initial: State = {
  screen: 'home',
  book: null,
  filePath: null,
  dirty: false,
  past: [],
  future: [],
  lastKey: null,
  lastTime: 0,
  currentPageId: null,
  selectedId: null,
  cropId: null
}

export const useBook = create<BookStore>()((set, get) => {
  /** Apply a change to a copy of the book and record the old one for undo. */
  function commit(fn: (draft: Book, s: State) => void, key?: string): void {
    const s = get()
    if (!s.book) return
    const draft = structuredClone(s.book)
    fn(draft, s)
    draft.updatedAt = new Date().toISOString()
    const now = Date.now()
    const merge = !!key && key === s.lastKey && now - s.lastTime < COALESCE_MS
    set({
      book: draft,
      dirty: true,
      past: merge ? s.past : [...s.past, s.book].slice(-HISTORY_LIMIT),
      future: [],
      lastKey: key ?? null,
      lastTime: now
    })
  }

  const currentPage = (b: Book, s: State): Page | undefined => b.pages.find((p) => p.id === s.currentPageId)

  function findFrame(b: Book, id: string): FrameElement | undefined {
    for (const p of b.pages) {
      const el = p.elements.find((e) => e.id === id)
      if (el && el.type === 'frame') return el
    }
    return undefined
  }

  /** Keep the current page valid after undo/redo or page deletion. */
  function fixSelection(book: Book, s: Pick<State, 'currentPageId' | 'selectedId'>): Partial<State> {
    const page = book.pages.find((p) => p.id === s.currentPageId) ?? book.pages[0]
    const selected = page?.elements.some((e) => e.id === s.selectedId) ? s.selectedId : null
    return { currentPageId: page?.id ?? null, selectedId: selected, cropId: null }
  }

  return {
    ...initial,

    goHome: () => set({ ...initial }),

    startNewBook: (title, size) => {
      const book = newBook(title, size, findTemplate(DEFAULT_FIRST_TEMPLATE))
      set({ ...initial, screen: 'editor', book, currentPageId: book.pages[0].id, dirty: true })
    },

    loadBook: (book, path) => {
      if (book.pages.length === 0) book.pages.push(pageFromTemplate(undefined))
      set({ ...initial, screen: 'editor', book, filePath: path, currentPageId: book.pages[0].id })
    },

    markSaved: (path) => set({ filePath: path, dirty: false }),

    undo: () => {
      const s = get()
      const prev = s.past[s.past.length - 1]
      if (!prev || !s.book) return
      set({ book: prev, past: s.past.slice(0, -1), future: [s.book, ...s.future], dirty: true, lastKey: null, ...fixSelection(prev, s) })
    },

    redo: () => {
      const s = get()
      const next = s.future[0]
      if (!next || !s.book) return
      set({ book: next, past: [...s.past, s.book], future: s.future.slice(1), dirty: true, lastKey: null, ...fixSelection(next, s) })
    },

    setTitle: (title) => commit((b) => void (b.title = title), 'title'),

    addAssets: (assets) => commit((b) => void b.assets.push(...assets)),

    removeAsset: (id) =>
      commit((b) => {
        b.assets = b.assets.filter((a) => a.id !== id)
        for (const p of b.pages) for (const e of p.elements) if (e.image?.assetId === id) e.image = null
      }),

    selectPage: (id) => set({ currentPageId: id, selectedId: null, cropId: null }),

    addPage: () => {
      let newId = ''
      commit((b, s) => {
        const idx = b.pages.findIndex((p) => p.id === s.currentPageId)
        const cur = b.pages[idx]
        const t = findTemplate(cur?.templateId) ?? findTemplate(DEFAULT_PAGE_TEMPLATE)
        const page = pageFromTemplate(t, cur?.background)
        newId = page.id
        b.pages.splice(idx + 1, 0, page)
      })
      set({ currentPageId: newId, selectedId: null, cropId: null })
    },

    duplicatePage: (id) => {
      let newId = ''
      commit((b) => {
        const idx = b.pages.findIndex((p) => p.id === id)
        if (idx < 0) return
        const copy = structuredClone(b.pages[idx])
        copy.id = newId = uid()
        copy.elements.forEach((e) => (e.id = uid()))
        b.pages.splice(idx + 1, 0, copy)
      })
      if (newId) set({ currentPageId: newId, selectedId: null, cropId: null })
    },

    deletePage: (id) => {
      const b0 = get().book
      if (!b0 || b0.pages.length <= 1) return
      const idx = b0.pages.findIndex((p) => p.id === id)
      commit((b) => void (b.pages = b.pages.filter((p) => p.id !== id)))
      const b = get().book!
      if (get().currentPageId === id) set({ currentPageId: b.pages[Math.max(0, idx - 1)].id, selectedId: null, cropId: null })
    },

    movePage: (from, to) =>
      commit((b) => {
        if (from === to || from < 0 || from >= b.pages.length) return
        const [p] = b.pages.splice(from, 1)
        b.pages.splice(Math.min(to, b.pages.length), 0, p)
      }),

    applyTemplate: (templateId) => {
      const t = findTemplate(templateId)
      if (!t) return
      commit((b, s) => {
        const page = currentPage(b, s)
        if (page) applyTemplateToPage(page, t)
      })
      set({ selectedId: null, cropId: null })
    },

    setBackground: (color) =>
      commit((b, s) => {
        const page = currentPage(b, s)
        if (page) page.background = color
      }, 'background'),

    select: (id) => set((s) => ({ selectedId: id, cropId: s.cropId && s.cropId === id ? s.cropId : null })),

    setCrop: (id) => set((s) => ({ cropId: id, selectedId: id ?? s.selectedId })),

    updateFrame: (id, patch, key) =>
      commit((b) => {
        const f = findFrame(b, id)
        if (f) Object.assign(f, patch)
      }, key && `${key}:${id}`),

    updateStyle: (id, patch, key) =>
      commit((b) => {
        const f = findFrame(b, id)
        if (f) Object.assign(f.style, patch)
      }, key && `${key}:${id}`),

    updateImage: (id, patch, key) =>
      commit((b) => {
        const f = findFrame(b, id)
        if (f?.image) Object.assign(f.image, patch)
      }, key && `${key}:${id}`),

    placeAsset: (frameId, assetId) => {
      commit((b) => {
        const f = findFrame(b, frameId)
        if (!f) return
        // Keep the look (filters) if the frame already had a photo.
        const filters = f.image?.filters
        f.image = newFrameImage(assetId)
        if (filters) f.image.filters = filters
      })
      set({ selectedId: frameId, cropId: null })
    },

    addFrameWithAsset: (assetId, x, y) => {
      const s = get()
      const b0 = s.book
      const asset = b0?.assets.find((a) => a.id === assetId)
      if (!b0 || !asset) return
      // About 40% of the page wide, keeping the photo's shape, centered on the drop point.
      const { widthMm, heightMm } = b0.pageSize
      let w = 0.4
      let h = (w * widthMm * asset.height) / asset.width / heightMm
      if (h > 0.6) {
        w *= 0.6 / h
        h = 0.6
      }
      const id = uid()
      commit((b, st) => {
        const page = currentPage(b, st)
        if (!page) return
        page.elements.push({
          id,
          type: 'frame',
          x: Math.min(1 - w, Math.max(0, x - w / 2)),
          y: Math.min(1 - h, Math.max(0, y - h / 2)),
          w,
          h,
          rotation: 0,
          image: newFrameImage(assetId),
          style: { borderWidthMm: 0, borderColor: '#ffffff', radiusMm: 0, shadow: false }
        })
      })
      set({ selectedId: id, cropId: null })
    },

    removeImage: (id) =>
      commit((b) => {
        const f = findFrame(b, id)
        if (f) f.image = null
      }),

    deleteElement: (id) => {
      commit((b) => {
        for (const p of b.pages) p.elements = p.elements.filter((e) => e.id !== id)
      })
      set({ selectedId: null, cropId: null })
    },

    reorderElement: (id, where) =>
      commit((b, s) => {
        const page = currentPage(b, s)
        if (!page) return
        const idx = page.elements.findIndex((e) => e.id === id)
        if (idx < 0) return
        const [el] = page.elements.splice(idx, 1)
        if (where === 'front') page.elements.push(el)
        else page.elements.unshift(el)
      })
  }
})

// Tell the main process whether there are unsaved changes, so closing the window can warn.
useBook.subscribe((s, prev) => {
  if (s.dirty !== prev.dirty) window.imecon.setDirty(s.dirty)
})
