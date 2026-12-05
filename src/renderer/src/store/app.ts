import { create } from 'zustand'

export type Screen = 'home' | 'editor' | 'templates' | 'viewer' | 'gallery'

interface AppState {
  screen: Screen
  /** Where the Templates screen's back button goes. */
  templatesReturn: 'home' | 'editor'
  /** The template open on the Templates screen; null = a new, unsaved template. */
  templateBase: { id: string; builtIn: boolean } | null
  /** Ready-made book whose preview window is open. */
  packId: string | null
  go(screen: Screen): void
}

export const useApp = create<AppState>()((set) => ({
  screen: 'home',
  templatesReturn: 'home',
  templateBase: null,
  packId: null,
  go: (screen) => set({ screen })
}))
