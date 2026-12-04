// State for one open document with undo/redo. The book editor and the template
// editor each use their own instance; components reach the right one through DocContext.
import { createContext, useContext } from 'react'
import { createStore, useStore, type StoreApi } from 'zustand'
import type { Asset, Book, FrameElement, FrameImage, FrameStyle, PageElement, Template } from '@shared/types'
import { applyTemplateToPage, cloneElements, fitTextHeights, newFrameImage, pageFromTemplate, uid } from '@/model/factory'

const HISTORY_LIMIT = 100
/** Edits with the same key this close together become one undo step (e.g. dragging a slider). */
const COALESCE_MS = 700

export type DocMode = 'book' | 'template'

export interface DocState {
  mode: DocMode
  /** For templates this is a stand-in book with one page. */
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
  /** Text box being typed into. */
  editingTextId: string | null
}

export interface DocActions {
  reset(): void
  load(book: Book, path: string | null, dirty?: boolean): void
  markSaved(path: string | null): void
  undo(): void
  redo(): void
  /** Re-measure text boxes (after fonts load) without adding an undo step. */
  refitText(): void

  setTitle(title: string): void
  addAssets(assets: Asset[]): void
  removeAsset(id: string): void

  selectPage(id: string): void
  addPage(t: Template | undefined, assets?: Asset[]): void
  duplicatePage(id: string): void
  deletePage(id: string): void
  movePage(from: number, to: number): void
  applyTemplate(t: Template, assets?: Asset[]): void
  setBackground(color: string): void

  select(id: string | null): void
  setCrop(id: string | null): void
  setEditingText(id: string | null): void

  /** Change any element in place. Same key within a short time = one undo step. */
  edit<T extends PageElement = PageElement>(id: string, fn: (el: T) => void, key?: string): void
  updateFrame(id: string, patch: Partial<Pick<FrameElement, 'x' | 'y' | 'w' | 'h' | 'rotation'>>, key?: string): void
  updateStyle(id: string, patch: Partial<FrameStyle>, key?: string): void
  updateImage(id: string, patch: Partial<FrameImage>, key?: string): void
  addElement(el: PageElement, assets?: Asset[]): void
  placeAsset(frameId: string, assetId: string): void
  addFrameWithAsset(assetId: string, x: number, y: number): void
  removeImage(id: string): void
  deleteElement(id: string): void
  duplicateElement(id: string): void
  reorderElement(id: string, where: 'front' | 'back'): void
}

export type DocStore = DocState & DocActions

const initial = (mode: DocMode): DocState => ({
  mode,
  book: null,
  filePath: null,
  dirty: false,
  past: [],
  future: [],
  lastKey: null,
  lastTime: 0,
  currentPageId: null,
  selectedId: null,
  cropId: null,
  editingTextId: null
})

export function createDocStore(mode: DocMode): StoreApi<DocStore> {
  return createStore<DocStore>()((set, get) => {
    /** Apply a change to a copy of the book and record the old one for undo. */
    function commit(fn: (draft: Book, s: DocState) => void, key?: string): void {
      const s = get()
      if (!s.book) return
      const draft = structuredClone(s.book)
      fn(draft, s)
      fitTextHeights(draft.pages, draft.pageSize)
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

    const currentPage = (b: Book, s: DocState): Book['pages'][number] | undefined => b.pages.find((p) => p.id === s.currentPageId)

    function findEl(b: Book, id: string): PageElement | undefined {
      for (const p of b.pages) {
        const el = p.elements.find((e) => e.id === id)
        if (el) return el
      }
      return undefined
    }

    function findFrame(b: Book, id: string): FrameElement | undefined {
      const el = findEl(b, id)
      return el?.type === 'frame' ? el : undefined
    }

    /** Keep the current page valid after undo/redo or page deletion. */
    function fixSelection(book: Book, s: Pick<DocState, 'currentPageId' | 'selectedId'>): Partial<DocState> {
      const page = book.pages.find((p) => p.id === s.currentPageId) ?? book.pages[0]
      const selected = page?.elements.some((e) => e.id === s.selectedId) ? s.selectedId : null
      return { currentPageId: page?.id ?? null, selectedId: selected, cropId: null, editingTextId: null }
    }

    const clearSel = { selectedId: null, cropId: null, editingTextId: null }

    return {
      ...initial(mode),

      reset: () => set(initial(mode)),

      load: (book, path, dirty = false) => {
        if (book.pages.length === 0) book.pages.push(pageFromTemplate(undefined))
        fitTextHeights(book.pages, book.pageSize)
        set({ ...initial(mode), book, filePath: path, dirty, currentPageId: book.pages[0].id })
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

      refitText: () => {
        const s = get()
        if (!s.book) return
        const draft = structuredClone(s.book)
        if (fitTextHeights(draft.pages, draft.pageSize)) set({ book: draft })
      },

      setTitle: (title) => commit((b) => void (b.title = title), 'title'),

      addAssets: (assets) => commit((b) => void b.assets.push(...assets)),

      removeAsset: (id) =>
        commit((b) => {
          b.assets = b.assets.filter((a) => a.id !== id)
          for (const p of b.pages) {
            for (const e of p.elements) if (e.type === 'frame' && e.image?.assetId === id) e.image = null
            p.elements = p.elements.filter((e) => !(e.type === 'sticker' && e.source.kind === 'asset' && e.source.assetId === id))
          }
        }),

      selectPage: (id) => set({ currentPageId: id, ...clearSel }),

      addPage: (t, assets) => {
        let newId = ''
        commit((b, s) => {
          if (assets?.length) b.assets.push(...assets)
          const idx = b.pages.findIndex((p) => p.id === s.currentPageId)
          const page = pageFromTemplate(t, b.pages[idx]?.background)
          newId = page.id
          b.pages.splice(idx + 1, 0, page)
        })
        set({ currentPageId: newId, ...clearSel })
      },

      duplicatePage: (id) => {
        let newId = ''
        commit((b) => {
          const idx = b.pages.findIndex((p) => p.id === id)
          if (idx < 0) return
          const copy = structuredClone(b.pages[idx])
          copy.id = newId = uid()
          copy.elements = cloneElements(copy.elements)
          b.pages.splice(idx + 1, 0, copy)
        })
        if (newId) set({ currentPageId: newId, ...clearSel })
      },

      deletePage: (id) => {
        const b0 = get().book
        if (!b0 || b0.pages.length <= 1) return
        const idx = b0.pages.findIndex((p) => p.id === id)
        commit((b) => void (b.pages = b.pages.filter((p) => p.id !== id)))
        const b = get().book!
        if (get().currentPageId === id) set({ currentPageId: b.pages[Math.max(0, idx - 1)].id, ...clearSel })
      },

      movePage: (from, to) =>
        commit((b) => {
          if (from === to || from < 0 || from >= b.pages.length) return
          const [p] = b.pages.splice(from, 1)
          b.pages.splice(Math.min(to, b.pages.length), 0, p)
        }),

      applyTemplate: (t, assets) => {
        commit((b, s) => {
          if (assets?.length) b.assets.push(...assets)
          const page = currentPage(b, s)
          if (page) applyTemplateToPage(page, t)
        })
        set(clearSel)
      },

      setBackground: (color) =>
        commit((b, s) => {
          const page = currentPage(b, s)
          if (page) page.background = color
        }, 'background'),

      select: (id) =>
        set((s) => ({
          selectedId: id,
          cropId: s.cropId && s.cropId === id ? s.cropId : null,
          editingTextId: s.editingTextId && s.editingTextId === id ? s.editingTextId : null
        })),

      setCrop: (id) => set((s) => ({ cropId: id, selectedId: id ?? s.selectedId, editingTextId: null })),

      setEditingText: (id) => set((s) => ({ editingTextId: id, selectedId: id ?? s.selectedId, cropId: null })),

      edit: (id, fn, key) =>
        commit((b) => {
          const el = findEl(b, id)
          if (el) fn(el as never)
        }, key && `${key}:${id}`),

      updateFrame: (id, patch, key) =>
        commit((b) => {
          const el = findEl(b, id)
          if (el) Object.assign(el, patch)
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

      addElement: (el, assets) => {
        commit((b, s) => {
          if (assets?.length) b.assets.push(...assets)
          const page = currentPage(b, s)
          if (!page) return
          // Adding the same thing twice would hide the second one exactly behind the first: step it.
          const taken = (x: number, y: number): boolean => page.elements.some((e) => Math.abs(e.x - x) < 0.005 && Math.abs(e.y - y) < 0.005)
          for (let i = 0; i < 12 && taken(el.x, el.y); i++) {
            el.x = Math.min(1 - el.w, el.x + 0.03)
            el.y = Math.min(1 - el.h, el.y + 0.03)
          }
          page.elements.push(el)
        })
        set({ selectedId: el.id, cropId: null, editingTextId: null })
      },

      placeAsset: (frameId, assetId) => {
        commit((b) => {
          const f = findFrame(b, frameId)
          if (!f) return
          // Keep the look (filters) if the frame already had a photo.
          const filters = f.image?.filters
          f.image = newFrameImage(assetId)
          if (filters) f.image.filters = filters
        })
        set({ selectedId: frameId, cropId: null, editingTextId: null })
      },

      addFrameWithAsset: (assetId, x, y) => {
        const b0 = get().book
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
        get().addElement({
          id: uid(),
          type: 'frame',
          x: Math.min(1 - w, Math.max(0, x - w / 2)),
          y: Math.min(1 - h, Math.max(0, y - h / 2)),
          w,
          h,
          rotation: 0,
          image: newFrameImage(assetId),
          style: { borderWidthMm: 0, borderColor: '#ffffff', radiusMm: 0, shadow: false }
        })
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
        set(clearSel)
      },

      duplicateElement: (id) => {
        const el = get().book && findEl(get().book!, id)
        if (!el) return
        const copy = { ...structuredClone(el), id: uid(), x: Math.min(el.x + 0.03, 1 - el.w), y: Math.min(el.y + 0.03, 1 - el.h) }
        get().addElement(copy)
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
}

/** The open book. Lives for the whole session so the Templates screen can return to it. */
export const bookStore = createDocStore('book')
/** The template being edited on the Templates screen. */
export const templateStore = createDocStore('template')

// Tell the main process whether the book has unsaved changes, so closing the window can warn.
bookStore.subscribe((s, prev) => {
  if (s.dirty !== prev.dirty) window.imecon.setDirty(s.dirty)
})

export const DocContext = createContext<StoreApi<DocStore>>(bookStore)

export function useDoc<T>(selector: (s: DocStore) => T): T {
  return useStore(useContext(DocContext), selector)
}

/** The store itself, for calling actions or reading state inside event handlers. */
export function useDocApi(): StoreApi<DocStore> {
  return useContext(DocContext)
}
