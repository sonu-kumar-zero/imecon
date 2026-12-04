// The Templates screen: create, edit, duplicate and delete page templates.
import { useStore } from 'zustand'
import type { PageSize, Template } from '@shared/types'
import { Icon } from '@/components/Icon'
import { PageThumb } from '@/components/PageThumb'
import { LibraryPanel } from '@/editor/library/LibraryPanel'
import { PageCanvas } from '@/editor/PageCanvas'
import { PropertiesPanel } from '@/editor/props/PropertiesPanel'
import { useEditorKeys } from '@/editor/useEditorKeys'
import { presetSize } from '@/model/factory'
import { STARTER_TEMPLATES } from '@/model/templates'
import { useApp } from '@/store/app'
import { DocContext, templateStore } from '@/store/docStore'
import { canLeaveTemplate, deleteTemplate, editTemplate, leaveTemplatesScreen, saveTemplate, setTemplatePreviewSize } from '@/store/io'
import { useLibrary } from '@/store/library'

const save = (asCopy: boolean): void => void saveTemplate(asCopy)
const NONE: never[] = []

const SIZES: { label: string; size: PageSize }[] = [
  { label: 'Square', size: presetSize('square') },
  { label: 'Portrait', size: presetSize('a4-portrait') },
  { label: 'Landscape', size: presetSize('a4-landscape') }
]

export function TemplatesScreen(): React.JSX.Element {
  useEditorKeys(templateStore, save)
  const doc = useStore(templateStore, (s) => s.book)
  const dirty = useStore(templateStore, (s) => s.dirty)
  const canUndo = useStore(templateStore, (s) => s.past.length > 0)
  const canRedo = useStore(templateStore, (s) => s.future.length > 0)
  const base = useApp((s) => s.templateBase)
  const returnTo = useApp((s) => s.templatesReturn)
  const mine = useLibrary((s) => s.templates)
  const { undo, redo, setTitle } = templateStore.getState()

  const open = (t: Template | null): void => {
    if (doc && t?.id === doc.id && !dirty) return
    if (canLeaveTemplate()) editTemplate(t)
  }

  const isBuiltIn = !!base?.builtIn
  const isSaved = !!base && !base.builtIn

  return (
    <DocContext.Provider value={templateStore}>
      <div className="templates-screen">
        <header className="toolbar">
          <button className="btn ghost" onClick={leaveTemplatesScreen}>
            <Icon name="chevronLeft" /> {returnTo === 'editor' ? 'Back to book' : 'My Books'}
          </button>
          <h2 className="screen-title">Templates</h2>
          <input className="title-input" value={doc?.title ?? ''} onChange={(e) => setTitle(e.target.value)} aria-label="Template name" maxLength={80} />
          {isBuiltIn && <span className="badge">Built-in · saving makes your own copy</span>}
          <span className={`save-state ${dirty ? 'unsaved' : ''}`}>{dirty ? 'Unsaved changes' : isSaved ? 'Saved' : ''}</span>
          <div className="toolbar-spacer" />
          <div className="segmented" title="Preview on a page shape (templates fit any page size)">
            {SIZES.map((s) => (
              <button key={s.label} className={doc?.pageSize.preset === s.size.preset ? 'active' : ''} onClick={() => setTemplatePreviewSize(s.size)}>
                {s.label}
              </button>
            ))}
          </div>
          <button className="icon-btn" onClick={undo} disabled={!canUndo} title="Undo"><Icon name="undo" /></button>
          <button className="icon-btn" onClick={redo} disabled={!canRedo} title="Redo"><Icon name="redo" /></button>
          {isSaved && (
            <>
              <button className="btn" onClick={() => saveTemplate(true)} title="Save a copy under a new name"><Icon name="duplicate" /> Duplicate</button>
              <button className="btn danger" title="Delete this template"
                onClick={() => doc && confirm(`Delete the template “${doc.title}”? Books that used it keep their pages.`) && deleteTemplate(doc.id)}>
                <Icon name="trash" />
              </button>
            </>
          )}
          <button className="btn primary" onClick={() => saveTemplate()} disabled={isSaved && !dirty}>
            <Icon name="save" /> {isBuiltIn ? 'Save as my copy' : 'Save'}
          </button>
        </header>

        <nav className="panel template-list">
          <button className="btn primary block" onClick={() => open(null)}><Icon name="plus" /> New template</button>
          <h4 className="panel-heading">My templates</h4>
          {mine.length === 0 && <p className="muted small-print">Templates you make or save will appear here.</p>}
          <TemplateItems list={mine} currentId={doc?.id} onOpen={open} />
          <h4 className="panel-heading">Built-in</h4>
          <TemplateItems list={STARTER_TEMPLATES} currentId={doc?.id} onOpen={open} />
        </nav>

        <LibraryPanel tabs={['text', 'shapes', 'stickers']} />
        <main className="stage-area">
          <PageCanvas />
        </main>
        <PropertiesPanel />
      </div>
    </DocContext.Provider>
  )
}

function TemplateItems({ list, currentId, onOpen }: { list: Template[]; currentId?: string; onOpen(t: Template): void }): React.JSX.Element {
  const size = useStore(templateStore, (s) => s.book?.pageSize) ?? presetSize('square')
  return (
    <div className="template-items">
      {list.map((t) => (
        <button key={t.id} className={`template-item ${t.id === currentId ? 'active' : ''}`} onClick={() => onOpen(t)}>
          <PageThumb page={{ background: t.background ?? '#ffffff', elements: t.elements }} pageSize={size} assets={NONE} maxWidth={56} maxHeight={56} />
          <span>{t.name}</span>
        </button>
      ))}
    </div>
  )
}
