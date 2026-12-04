import { useMemo, useState } from 'react'
import type { Asset } from '@shared/types'
import { Icon } from '@/components/Icon'
import { assetUrl } from '@/model/factory'
import { useDoc, useDocApi } from '@/store/docStore'
import { ASSET_MIME, droppedPaths, importFiles, importFolder, isFileDrag } from '@/store/io'

const NONE: never[] = []

export function PhotosTab(): React.JSX.Element {
  const api = useDocApi()
  const assets = useDoc((s) => s.book?.assets ?? NONE)
  const pages = useDoc((s) => s.book?.pages ?? NONE)
  const photos = useMemo(() => assets.filter((a) => a.kind !== 'sticker'), [assets])
  const [over, setOver] = useState(false)
  const [busy, setBusy] = useState(false)

  const usage = useMemo(() => {
    const m = new Map<string, number>()
    for (const p of pages) for (const e of p.elements) if (e.type === 'frame' && e.image) m.set(e.image.assetId, (m.get(e.image.assetId) ?? 0) + 1)
    return m
  }, [pages])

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
    const s = api.getState()
    const page = s.book?.pages.find((p) => p.id === s.currentPageId)
    if (!page) return
    const frames = page.elements.filter((e) => e.type === 'frame')
    const target = frames.find((e) => e.id === s.selectedId) ?? frames.find((e) => !e.image)
    if (target) s.placeAsset(target.id, a.id)
    else s.addFrameWithAsset(a.id, 0.5, 0.5)
  }

  const remove = (a: Asset): void => {
    const n = usage.get(a.id) ?? 0
    if (n && !confirm(`"${a.name}" is used in ${n} ${n === 1 ? 'frame' : 'frames'}. Remove it from the book anyway?`)) return
    api.getState().removeAsset(a.id)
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

      {photos.length === 0 ? (
        <div className="library-empty">
          <Icon name="image" size={36} />
          <p>Drag photos here from your computer, or use the buttons above.</p>
        </div>
      ) : (
        <>
          <p className="muted small-print">Drag a photo onto a frame. Double-click to fill the selected frame.</p>
          <div className="asset-grid">
            {photos.map((a) => (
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
