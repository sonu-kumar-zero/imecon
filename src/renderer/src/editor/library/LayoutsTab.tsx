import { useState } from 'react'
import type { Template } from '@shared/types'
import { Icon } from '@/components/Icon'
import { PageThumb } from '@/components/PageThumb'
import { PromptDialog } from '@/components/PromptDialog'
import { STARTER_TEMPLATES } from '@/model/templates'
import { useDoc, useDocApi } from '@/store/docStore'
import { applyTemplate, openTemplatesScreen, savePageAsTemplate } from '@/store/io'
import { useLibrary } from '@/store/library'

const NONE: never[] = []

export function LayoutsTab(): React.JSX.Element {
  const api = useDocApi()
  const pageSize = useDoc((s) => s.book!.pageSize)
  const currentTemplate = useDoc((s) => s.book?.pages.find((p) => p.id === s.currentPageId)?.templateId)
  const mine = useLibrary((s) => s.templates)
  const [naming, setNaming] = useState(false)
  const [saved, setSaved] = useState<string | null>(null)

  const grid = (list: Template[]): React.JSX.Element => (
    <div className="template-grid">
      {list.map((t) => (
        <button key={t.id} className={`template ${currentTemplate === t.id ? 'active' : ''}`} onClick={() => applyTemplate(api, t)} title={t.name}>
          <PageThumb page={{ background: t.background ?? '#ffffff', elements: t.elements }} pageSize={pageSize} assets={NONE} maxWidth={92} maxHeight={92} />
          <span>{t.name}</span>
        </button>
      ))}
    </div>
  )

  return (
    <div className="library-body">
      <div className="library-actions">
        <button className="btn small primary" onClick={() => setNaming(true)}>
          <Icon name="save" /> Save page as template
        </button>
      </div>
      <button className="link-btn" onClick={() => openTemplatesScreen('editor')}>
        Create or edit templates →
      </button>
      {saved && <p className="note">Saved “{saved}” to My templates.</p>}
      <p className="muted small-print">Click a layout to use it on this page. Photos and text already on the page move into the new layout.</p>

      {mine.length > 0 && (
        <>
          <h4 className="panel-heading">My templates</h4>
          {grid(mine)}
        </>
      )}
      <h4 className="panel-heading">Built-in</h4>
      {grid(STARTER_TEMPLATES)}

      {naming && (
        <PromptDialog
          title="Save page as template"
          label="Template name"
          initial="My template"
          confirm="Save template"
          onDone={async (name) => {
            setNaming(false)
            if (!name) return
            await savePageAsTemplate(name)
            setSaved(name)
          }}
        />
      )}
    </div>
  )
}
