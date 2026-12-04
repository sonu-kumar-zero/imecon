// App-wide library: the user's own templates and stickers (shared by every book).
import { create } from 'zustand'
import type { LibrarySticker, StickerSource, Asset, Template } from '@shared/types'
import { STARTER_TEMPLATES } from '@/model/templates'
import { builtinStickerUrl } from '@/model/stickers'
import { assetUrl, libraryStickerUrl } from '@/model/factory'

interface LibraryState {
  templates: Template[]
  stickers: LibrarySticker[]
  loaded: boolean
  refresh(): Promise<void>
}

export const useLibrary = create<LibraryState>()((set) => ({
  templates: [],
  stickers: [],
  loaded: false,
  refresh: async () => {
    const [templates, stickers] = await Promise.all([window.imecon.templatesList(), window.imecon.stickersList()])
    set({ templates, stickers, loaded: true })
  }
}))

export function findTemplate(id: string | undefined): Template | undefined {
  if (!id) return undefined
  return STARTER_TEMPLATES.find((t) => t.id === id) ?? useLibrary.getState().templates.find((t) => t.id === id)
}

/** Image URL for a sticker, or null for emoji (drawn as text) and missing stickers. */
export function stickerUrl(source: StickerSource, assets: Asset[]): string | null {
  switch (source.kind) {
    case 'builtin':
      return builtinStickerUrl(source.id)
    case 'asset': {
      const a = assets.find((x) => x.id === source.assetId)
      return a ? assetUrl(a) : null
    }
    case 'library': {
      const s = useLibrary.getState().stickers.find((x) => x.id === source.stickerId)
      return s ? libraryStickerUrl(s.file) : null
    }
    default:
      return null
  }
}
