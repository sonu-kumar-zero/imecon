import { Icon } from '@/components/Icon'
import { bookStore } from '@/store/docStore'
import { goHome, openTemplatesScreen, saveBook } from '@/store/io'
import { useState } from 'react'
import { useStore } from 'zustand'
import { useApp } from '@/store/app'
import { ExportDialog } from './ExportDialog'
import { PublishDialog } from './PublishDialog'

const useBook = <T,>(sel: (s: ReturnType<typeof bookStore.getState>) => T): T => useStore(bookStore, sel)

export function Toolbar(): React.JSX.Element {
  const title = useBook((s) => s.book?.title ?? '')
  const dirty = useBook((s) => s.dirty)
  const canUndo = useBook((s) => s.past.length > 0)
  const canRedo = useBook((s) => s.future.length > 0)
  const filePath = useBook((s) => s.filePath)
  const { setTitle, undo, redo } = bookStore.getState()
  const [exporting, setExporting] = useState(false)
  const [publishing, setPublishing] = useState(false)
  const mod = window.imecon.platform === 'darwin' ? '⌘' : 'Ctrl+'

  return (
    <header className="toolbar">
      <button className="logo small" onClick={goHome} title="Back to My Books">
        <span className="logo-mark"><Icon name="book" size={18} /></span>
        imecon
      </button>
      <input className="title-input" value={title} onChange={(e) => setTitle(e.target.value)} aria-label="Book title" maxLength={120} />
      <span className={`save-state ${dirty ? 'unsaved' : ''}`} title={filePath ?? 'Not saved yet'}>
        {dirty ? 'Unsaved changes' : 'Saved'}
      </span>
      <div className="toolbar-spacer" />
      <button className="icon-btn" onClick={undo} disabled={!canUndo} title={`Undo (${mod}Z)`}><Icon name="undo" /></button>
      <button className="icon-btn" onClick={redo} disabled={!canRedo} title={`Redo (${mod}Shift+Z)`}><Icon name="redo" /></button>
      <button className="btn ghost" onClick={() => openTemplatesScreen('editor')} title="Create and edit templates">
        <Icon name="templates" /> Templates
      </button>
      <button className="btn ghost" onClick={() => useApp.getState().go('viewer')} title="See the book as a flipbook">
        <Icon name="eye" /> Preview
      </button>
      <button className="btn ghost" onClick={() => setExporting(true)} title="Export as PDF or images">
        <Icon name="export" /> Export
      </button>
      <button className="btn ghost" onClick={() => setPublishing(true)} title="Make a ready-made book others can start from">
        <Icon name="book" /> Publish
      </button>
      <button className="btn" onClick={() => saveBook(true)} title={`Save as a new file (${mod}Shift+S)`}>Save as…</button>
      <button className="btn primary" onClick={() => saveBook()} title={`Save (${mod}S)`}><Icon name="save" /> Save</button>
      {exporting && <ExportDialog onClose={() => setExporting(false)} />}
      {publishing && <PublishDialog onClose={() => setPublishing(false)} />}
    </header>
  )
}
