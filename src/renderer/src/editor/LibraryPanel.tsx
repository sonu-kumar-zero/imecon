import { useMemo, useState } from 'react'
import type { Asset } from '@shared/types'
import { Icon } from '@/components/Icon'
import { PageThumb } from '@/components/PageThumb'
import { assetUrl } from '@/model/factory'
import { STARTER_TEMPLATES } from '@/model/templates'
import { useBook } from '@/store/bookStore'
import { ASSET_MIME, droppedPaths, importFiles, importFolder, isFileDrag } from '@/store/io'

type Tab = 'photos' | 'layouts'

export function LibraryPanel(): React.JSX.Element {
  const [tab, setTab] = useState<Tab>('photos')
  return (
    <aside className="panel library">
      <div className="tabs">
        <button className={tab === 'photos' ? 'active' : ''} onClick={() => setTab('photos')}>
          <Icon name="image" /> Photos
        </button>
        <button className={tab === 'layouts' ? 'active' : ''} onClick={() => setTab('layouts')}>
          <Icon name="layout" /> Layouts
        </button>
      </div>
      {tab === 'photos' ? <Photos /> : <Layouts />}
    </aside>
  )
}

function Photos(): React.JSX.Element {
  const book = useBook((s) => s.book)!
  const [over, setOver] = useState(false)
  const [busy, setBusy] = useState(false)

  const usage = useMemo(() => {
    const m = new Map<string, number>()
    for (const p of book.pages) for (const e of p.elements) if (e.image) m.set(e.image.assetId, (m.get(e.image.assetId) ?? 0) + 1)
    return m
  }, [book.pages])

  const run = async (fn: () => Promise<unknown>): Promise<void> => {
    setBusy(true)
    try {
      await fn()
    } finally {
      setBusy(false)
    }
  }

  /** Double-click: put the photo into the selected frame, or the first empty one. */
  const quickPlace = (a: Asset): void => {
    const s = useBook.getState()
    const page = s.book?.pages.find((p) => p.id === s.currentPageId)
    if (!page) return
    const target = page.elements.find((e) => e.id === s.selectedId) ?? page.elements.find((e) => e.type === 'frame' && !e.image)
    if (target) s.placeAsset(target.id, a.id)
    else s.addFrameWithAsset(a.id, 0.5, 0.5)
  }

  const remove = (a: Asset): void => {
    const n = usage.get(a.id) ?? 0
    if (n && !confirm(`"${a.name}" is used in ${n} ${n === 1 ? 'frame' : 'frames'}. Remove it from the book anyway?`)) return
    useBook.getState().removeAsset(a.id)
  }

  return (
    <div
      className={`library-body ${over ? 'drag-over' : ''}`}
      onDragOver={(e) => {
        if (!isFileDrag(e)) return
        e.preventDefault()
        setOver(true)
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        if (!isFileDrag(e)) return
        e.preventDefault()
        setOver(false)
        run(() => importFiles(droppedPaths(e)))
      }}
    >
      <div className="library-actions">
        <button className="btn small primary" disabled={busy} onClick={() => run(() => importFiles())}>
          <Icon name="plus" /> Photos
        </button>
        <button className="btn small" disabled={busy} onClick={() => run(importFolder)}>
          <Icon name="folder" /> Folder
        </button>
      </div>
      {busy && <p className="muted center">Importing…</p>}

      {book.assets.length === 0 ? (
        <div className="library-empty">
          <Icon name="image" size={36} />
          <p>Drag photos here from your computer, or use the buttons above.</p>
        </div>
      ) : (
        <>
          <p className="muted small-print">Drag a photo onto a frame. Double-click to fill the selected frame.</p>
          <div className="asset-grid">
            {book.assets.map((a) => (
              <div
                key={a.id}
                className="asset"
                title={a.name}
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.setData(ASSET_MIME, a.id)
                  e.dataTransfer.effectAllowed = 'copy'
                }}
                onDoubleClick={() => quickPlace(a)}
              >
                <img src={assetUrl(a)} alt={a.name} loading="lazy" draggable={false} />
                {usage.get(a.id) ? <span className="asset-used" title="Used in the book"><Icon name="check" size={12} /></span> : null}
                <button className="icon-btn asset-remove" title="Remove from book" onClick={() => remove(a)}>
                  <Icon name="x" size={12} />
                </button>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  )
}

function Layouts(): React.JSX.Element {
  const book = useBook((s) => s.book)!
  const page = useBook((s) => s.book?.pages.find((p) => p.id === s.currentPageId))
  return (
    <div className="library-body">
      <p className="muted small-print">Click a layout to use it on this page. Photos already on the page move into the new frames.</p>
      <div className="template-grid">
        {STARTER_TEMPLATES.map((t) => (
          <button key={t.id} className={`template ${page?.templateId === t.id ? 'active' : ''}`}
            onClick={() => useBook.getState().applyTemplate(t.id)} title={t.name}>
            <PageThumb page={{ background: '#ffffff', elements: t.elements }} pageSize={book.pageSize} assets={[]} maxWidth={92} maxHeight={92} />
            <span>{t.name}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
