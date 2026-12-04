import { useEffect } from 'react'
import type { StoreApi } from 'zustand'
import type { DocStore } from '@/store/docStore'

function isTyping(t: EventTarget | null): boolean {
  return t instanceof HTMLElement && (t.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName))
}

/** Keyboard shortcuts shared by the book editor and the template editor. */
export function useEditorKeys(store: StoreApi<DocStore>, onSave: (saveAs: boolean) => void): void {
  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      const s = store.getState()
      const mod = e.ctrlKey || e.metaKey
      const key = e.key.toLowerCase()
      if (mod && key === 's') {
        e.preventDefault()
        onSave(e.shiftKey)
        return
      }
      if (isTyping(e.target) || document.querySelector('.modal-backdrop')) return
      const sel = s.selectedId
      if (mod && key === 'z') {
        e.preventDefault()
        if (e.shiftKey) s.redo()
        else s.undo()
      } else if (mod && key === 'y') {
        e.preventDefault()
        s.redo()
      } else if (mod && key === 'd' && sel) {
        e.preventDefault()
        s.duplicateElement(sel)
      } else if (key === 'escape') {
        if (s.cropId) s.setCrop(null)
        else s.select(null)
      } else if ((key === 'delete' || key === 'backspace') && sel) {
        e.preventDefault()
        s.deleteElement(sel)
      } else if (key === 'enter' && sel) {
        // Enter starts typing in a selected text box.
        const el = s.book?.pages.flatMap((p) => p.elements).find((x) => x.id === sel)
        if (el?.type === 'text') {
          e.preventDefault()
          s.setEditingText(sel)
        }
      } else if (key.startsWith('arrow') && sel && s.book) {
        // Nudge by 1 mm (10 mm with Shift).
        e.preventDefault()
        const step = e.shiftKey ? 10 : 1
        const dx = key === 'arrowleft' ? -step : key === 'arrowright' ? step : 0
        const dy = key === 'arrowup' ? -step : key === 'arrowdown' ? step : 0
        const { widthMm, heightMm } = s.book.pageSize
        s.edit(sel, (el) => {
          el.x += dx / widthMm
          el.y += dy / heightMm
        }, 'nudge')
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [store, onSave])
}
