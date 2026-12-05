// "Publish as ready-made book": turn the open book into a .imeconbook pack file.
import { useState } from 'react'
import { useStore } from 'zustand'
import { PACK_CATEGORIES } from '@shared/types'
import { Icon } from '@/components/Icon'
import { bookStore } from '@/store/docStore'
import { publishOpenBook, showPack, usePacks, type PublishFields } from '@/store/packs'

const AUTHOR_KEY = 'imecon.publish.author'

export function PublishDialog({ onClose }: { onClose(): void }): React.JSX.Element {
  const b = useStore(bookStore, (s) => s.book)
  const earlier = usePacks((s) => s.packs.find((p) => p.id === b?.publishedPackId))
  const [fields, setFields] = useState<PublishFields>(() => ({
    name: earlier?.name ?? b?.title ?? '',
    category: earlier?.category ?? 'Other',
    description: earlier?.description ?? '',
    author: earlier?.author ?? localStorage.getItem(AUTHOR_KEY) ?? '',
    priceLabel: earlier?.priceLabel ?? 'Free'
  }))
  const [update, setUpdate] = useState(true)
  const [progress, setProgress] = useState<string | null>(null)
  const [done, setDone] = useState<{ path: string; id: string } | null>(null)
  const set = (patch: Partial<PublishFields>): void => setFields((f) => ({ ...f, ...patch }))

  if (!b) return <></>
  const photos = b.pages.reduce((n, p) => n + p.elements.filter((e) => e.type === 'frame').length, 0)
  const filled = b.pages.reduce((n, p) => n + p.elements.filter((e) => e.type === 'frame' && e.image).length, 0)

  const publish = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    if (!fields.name.trim()) return
    localStorage.setItem(AUTHOR_KEY, fields.author.trim())
    setProgress('Drawing preview pages…')
    try {
      const path = await publishOpenBook(
        { ...fields, name: fields.name.trim(), author: fields.author.trim(), priceLabel: fields.priceLabel.trim() || 'Free' },
        update,
        (d, t) => setProgress(d < t ? `Drawing preview page ${d + 1} of ${t}…` : 'Saving…')
      )
      const id = bookStore.getState().book?.publishedPackId
      if (path && id) setDone({ path, id })
    } finally {
      setProgress(null)
    }
  }

  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && !progress && onClose()}>
      {b.fromPack ? (
        <div className="modal small" onKeyDown={(e) => e.key === 'Escape' && onClose()}>
          <h2>Publish as ready-made book</h2>
          <p className="publish-note">
            This book was started from the ready-made book <b>“{b.fromPack.name}”</b>, so it can't be published as a new ready-made book.
            Start from <b>New book</b> to design your own.
          </p>
          <div className="modal-actions">
            <button className="btn primary" autoFocus onClick={onClose}>OK</button>
          </div>
        </div>
      ) : done ? (
        <div className="modal small" onKeyDown={(e) => e.key === 'Escape' && onClose()}>
          <h2>Published!</h2>
          <p className="publish-note">
            The ready-made book was saved as <b>{done.path.split(/[\\/]/).pop()}</b>. Share or sell that file; anyone with imecon can
            import it. It was also added to your ready-made books on the Home screen.
          </p>
          <div className="modal-actions">
            <button className="btn" onClick={() => window.imecon.showInFolder(done.path)}><Icon name="folder" /> Show file</button>
            <button className="btn" onClick={() => { onClose(); showPack(done.id) }}><Icon name="eye" /> See it</button>
            <button className="btn primary" autoFocus onClick={onClose}>Done</button>
          </div>
        </div>
      ) : (
        <form className="modal" onSubmit={publish} onKeyDown={(e) => e.key === 'Escape' && !progress && onClose()}>
          <h2>Publish as ready-made book</h2>
          <p className="publish-note">
            Makes a <b>.imeconbook</b> file others can start their own book from. The photos in your frames ({filled} of {photos}) are shown
            only in the preview pictures: people get the design with empty frames, never your photos.
          </p>
          <label className="field">
            <span>Name</span>
            <input autoFocus value={fields.name} onChange={(e) => set({ name: e.target.value })} maxLength={80} required />
          </label>
          <div className="field-row">
            <label className="field">
              <span>Category</span>
              <select value={fields.category} onChange={(e) => set({ category: e.target.value })}>
                {PACK_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
              </select>
            </label>
            <label className="field">
              <span>Price label</span>
              <input value={fields.priceLabel} onChange={(e) => set({ priceLabel: e.target.value })} maxLength={20} placeholder="Free" />
            </label>
          </div>
          <label className="field">
            <span>Made by</span>
            <input value={fields.author} onChange={(e) => set({ author: e.target.value })} maxLength={80} placeholder="Your name or studio" />
          </label>
          <label className="field">
            <span>Description</span>
            <textarea value={fields.description} onChange={(e) => set({ description: e.target.value })} maxLength={400}
              placeholder="What is this book for? What's inside?" />
          </label>
          {earlier && (
            <label className="check">
              <input type="checkbox" checked={update} onChange={(e) => setUpdate(e.target.checked)} />
              Update “{earlier.name}” (published before) instead of making a new one
            </label>
          )}
          <div className="modal-actions">
            {progress && <span className="publish-note" style={{ margin: '0 auto 0 0' }}>{progress}</span>}
            <button type="button" className="btn ghost" onClick={onClose} disabled={!!progress}>Cancel</button>
            <button type="submit" className="btn primary" disabled={!!progress || !fields.name.trim()}>Publish…</button>
          </div>
        </form>
      )}
    </div>
  )
}
