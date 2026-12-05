// Preview of a ready-made book, page by page, and starting a book from it.
import { useEffect, useState } from 'react'
import type { PageSize, PageSizePreset } from '@shared/types'
import { Icon } from '@/components/Icon'
import { PAGE_PRESETS, pageSizeLabel } from '@/model/factory'
import { useApp } from '@/store/app'
import { removePack, showPack, startFromPack, usePacks } from '@/store/packs'

type Preset = Exclude<PageSizePreset, 'custom'>

export function PackDialog(): React.JSX.Element | null {
  const id = useApp((s) => s.packId)
  const pack = usePacks((s) => s.packs.find((p) => p.id === id))
  const [previews, setPreviews] = useState<string[] | null>(null)
  const [index, setIndex] = useState(0)
  const [title, setTitle] = useState('')
  /** 'designed' = the size the book was made for. */
  const [size, setSize] = useState<'designed' | Preset>('designed')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!id) return
    let live = true
    setPreviews(null)
    setIndex(0)
    setSize('designed')
    window.imecon.packPreviews(id).then((p) => live && setPreviews(p))
    return () => {
      live = false
    }
  }, [id])
  useEffect(() => setTitle(pack?.name ?? ''), [pack?.id, pack?.name])

  if (!id || !pack) return null
  const close = (): void => showPack(null)
  const count = previews?.length ?? 0
  const go = (d: number): void => setIndex((i) => Math.max(0, Math.min(count - 1, i + d)))
  const designed = pack.pageSize
  // The designed size is offered first; presets that match it aren't shown twice.
  const presets = (Object.keys(PAGE_PRESETS) as Preset[]).filter(
    (p) => !(PAGE_PRESETS[p].widthMm === designed.widthMm && PAGE_PRESETS[p].heightMm === designed.heightMm)
  )
  const chosen: PageSize =
    size === 'designed' ? designed : { preset: size, widthMm: PAGE_PRESETS[size].widthMm, heightMm: PAGE_PRESETS[size].heightMm }

  const start = async (): Promise<void> => {
    setBusy(true)
    await startFromPack(pack, title.trim() || pack.name, chosen)
    setBusy(false)
  }
  const remove = async (): Promise<void> => {
    if (!confirm(`Remove “${pack.name}” from your ready-made books? Books you already made from it are kept.`)) return
    close()
    await removePack(pack.id)
  }

  const shape = (w: number, h: number): React.JSX.Element => {
    const k = 50 / Math.max(w, h)
    return (
      <span className="size-shape-box">
        <span className="size-shape" style={{ width: w * k, height: h * k }} />
      </span>
    )
  }

  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div className="modal pack-modal" tabIndex={-1} ref={(el) => el?.focus()}
        onKeyDown={(e) => {
          if (e.key === 'Escape') close()
          if ((e.target as HTMLElement).tagName === 'INPUT') return
          if (e.key === 'ArrowLeft') go(-1)
          if (e.key === 'ArrowRight') go(1)
        }}>
        <section className="pack-preview">
          <div className="pack-stage">
            <button className="icon-btn pack-nav" onClick={() => go(-1)} disabled={index === 0} title="Previous page">
              <Icon name="chevronLeft" size={22} />
            </button>
            <div className="pack-page">
              {previews?.[index] ? <img src={previews[index]} alt={`Page ${index + 1}`} draggable={false} /> : <div className="pack-loading">Loading pages…</div>}
            </div>
            <button className="icon-btn pack-nav" onClick={() => go(1)} disabled={index >= count - 1} title="Next page">
              <Icon name="chevronRight" size={22} />
            </button>
          </div>
          <div className="pack-strip">
            {previews?.map((p, i) => (
              <button key={i} className={`pack-strip-item ${i === index ? 'active' : ''}`} onClick={() => setIndex(i)} title={`Page ${i + 1}`}>
                <img src={p} alt="" draggable={false} />
              </button>
            ))}
          </div>
        </section>

        <section className="pack-info">
          <div className="pack-tags">
            <span className="chip small on">{pack.category}</span>
            <span className="price-badge inline">{pack.priceLabel || 'Free'}</span>
          </div>
          <h2>{pack.name}</h2>
          {pack.author && <div className="pack-author">by {pack.author}</div>}
          {pack.description && <p className="pack-desc">{pack.description}</p>}
          <div className="pack-facts">
            {pack.pageCount} pages · {pack.photoCount} photos · {pageSizeLabel(designed)}
          </div>
          <p className="pack-note">
            <Icon name="image" size={16} /> The pictures are samples. Your book starts with empty frames: drag your own photos into them.
          </p>

          <label className="field">
            <span>Your book's title</span>
            <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} />
          </label>
          <div className="field">
            <span>Page size</span>
            <div className="size-options pack-sizes">
              <button type="button" className={`size-option ${size === 'designed' ? 'active' : ''}`} onClick={() => setSize('designed')}>
                {shape(designed.widthMm, designed.heightMm)}
                <b>As designed</b>
                <small>{designed.widthMm} × {designed.heightMm} mm</small>
              </button>
              {presets.map((p) => (
                <button type="button" key={p} className={`size-option ${size === p ? 'active' : ''}`} onClick={() => setSize(p)}>
                  {shape(PAGE_PRESETS[p].widthMm, PAGE_PRESETS[p].heightMm)}
                  <b>{PAGE_PRESETS[p].label}</b>
                  <small>Layouts stretch</small>
                </button>
              ))}
            </div>
          </div>

          <div className="modal-actions">
            {pack.source === 'imported' && (
              <button className="btn danger ghost pack-remove" onClick={remove}><Icon name="trash" /> Remove</button>
            )}
            <button className="btn ghost" onClick={close}>Close</button>
            <button className="btn primary" onClick={start} disabled={busy}>
              <Icon name="plus" /> Start this book
            </button>
          </div>
        </section>
      </div>
    </div>
  )
}
