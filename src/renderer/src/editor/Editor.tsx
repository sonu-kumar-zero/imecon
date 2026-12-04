import { useEffect } from 'react'
import { useBook } from '@/store/bookStore'
import { saveBook } from '@/store/io'
import { LibraryPanel } from './LibraryPanel'
import { PageCanvas } from './PageCanvas'
import { PageStrip } from './PageStrip'
import { PropertiesPanel } from './PropertiesPanel'
import { Toolbar } from './Toolbar'

function isTyping(t: EventTarget | null): boolean {
  return t instanceof HTMLElement && (t.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName))
}

export function Editor(): React.JSX.Element {
  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      const s = useBook.getState()
      const mod = e.ctrlKey || e.metaKey
      const key = e.key.toLowerCase()
      if (mod && key === 's') {
        e.preventDefault()
        saveBook(e.shiftKey)
        return
      }
      if (isTyping(e.target)) return
      if (mod && key === 'z') {
        e.preventDefault()
        if (e.shiftKey) s.redo()
        else s.undo()
      } else if (mod && key === 'y') {
        e.preventDefault()
        s.redo()
      } else if (key === 'escape') {
        if (s.cropId) s.setCrop(null)
        else s.select(null)
      } else if ((key === 'delete' || key === 'backspace') && s.selectedId) {
        e.preventDefault()
        s.deleteElement(s.selectedId)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <div className="editor">
      <Toolbar />
      <LibraryPanel />
      <main className="stage-area">
        <PageCanvas />
      </main>
      <PropertiesPanel />
      <PageStrip />
    </div>
  )
}
