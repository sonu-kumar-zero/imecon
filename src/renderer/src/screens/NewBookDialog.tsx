import { useState } from 'react'
import type { PageSizePreset } from '@shared/types'
import { PAGE_PRESETS } from '@/model/factory'
import { createBook } from '@/store/io'

const MIN_MM = 50
const MAX_MM = 1000

export function NewBookDialog({ onClose }: { onClose(): void }): React.JSX.Element {
  const [title, setTitle] = useState('My picture book')
  const [preset, setPreset] = useState<PageSizePreset>('square')
  const [customW, setCustomW] = useState(200)
  const [customH, setCustomH] = useState(150)

  const size =
    preset === 'custom'
      ? { preset, widthMm: customW, heightMm: customH }
      : { preset, widthMm: PAGE_PRESETS[preset].widthMm, heightMm: PAGE_PRESETS[preset].heightMm }
  const valid = size.widthMm >= MIN_MM && size.widthMm <= MAX_MM && size.heightMm >= MIN_MM && size.heightMm <= MAX_MM

  const submit = (e: React.FormEvent): void => {
    e.preventDefault()
    if (!valid) return
    onClose()
    createBook(title.trim() || 'My picture book', size)
  }

  const options: { id: PageSizePreset; label: string; w: number; h: number; sub: string }[] = [
    ...(Object.keys(PAGE_PRESETS) as (keyof typeof PAGE_PRESETS)[]).map((id) => ({
      id,
      label: PAGE_PRESETS[id].label,
      w: PAGE_PRESETS[id].widthMm,
      h: PAGE_PRESETS[id].heightMm,
      sub: `${PAGE_PRESETS[id].widthMm} × ${PAGE_PRESETS[id].heightMm} mm`
    })),
    { id: 'custom', label: 'Custom', w: customW, h: customH, sub: 'Your own size' }
  ]

  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <form className="modal" onSubmit={submit} onKeyDown={(e) => e.key === 'Escape' && onClose()}>
        <h2>New book</h2>
        <label className="field">
          <span>Title</span>
          <input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} />
        </label>

        <div className="field">
          <span>Page size</span>
          <div className="size-options">
            {options.map((o) => {
              const k = 56 / Math.max(o.w, o.h, 1)
              return (
                <button type="button" key={o.id} className={`size-option ${preset === o.id ? 'active' : ''}`}
                  onClick={() => setPreset(o.id)}>
                  <span className="size-shape-box">
                    <span className="size-shape" style={{ width: Math.max(8, o.w * k), height: Math.max(8, o.h * k) }} />
                  </span>
                  <b>{o.label}</b>
                  <small>{o.sub}</small>
                </button>
              )
            })}
          </div>
        </div>

        {preset === 'custom' && (
          <div className="custom-size">
            <label className="field">
              <span>Width (mm)</span>
              <input type="number" min={MIN_MM} max={MAX_MM} value={customW} onChange={(e) => setCustomW(Number(e.target.value))} />
            </label>
            <span className="times">×</span>
            <label className="field">
              <span>Height (mm)</span>
              <input type="number" min={MIN_MM} max={MAX_MM} value={customH} onChange={(e) => setCustomH(Number(e.target.value))} />
            </label>
          </div>
        )}
        {!valid && <p className="error">Width and height must be between {MIN_MM} and {MAX_MM} mm.</p>}

        <div className="modal-actions">
          <button type="button" className="btn ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn primary" disabled={!valid}>Create book</button>
        </div>
      </form>
    </div>
  )
}
