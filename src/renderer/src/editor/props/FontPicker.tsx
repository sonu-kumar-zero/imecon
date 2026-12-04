import { useEffect, useMemo, useRef, useState } from 'react'
import { BUNDLED_FONTS, isBundledFont, listSystemFonts } from '@/model/fonts'

/** Font list: the bundled fonts first, then the fonts installed on this computer. */
export function FontPicker({ value, onChange }: { value: string; onChange(family: string): void }): React.JSX.Element {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [system, setSystem] = useState<string[] | null>(null)
  const box = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    listSystemFonts().then(setSystem)
    const close = (e: MouseEvent): void => {
      if (!box.current?.contains(e.target as Node)) setOpen(false)
    }
    window.addEventListener('mousedown', close)
    return () => window.removeEventListener('mousedown', close)
  }, [open])

  const q = query.trim().toLowerCase()
  const bundled = BUNDLED_FONTS.filter((f) => f.family.toLowerCase().includes(q))
  const sys = useMemo(() => (system ?? []).filter((f) => f.toLowerCase().includes(q)).slice(0, 300), [system, q])

  const pick = (family: string): void => {
    onChange(family)
    setOpen(false)
    setQuery('')
  }

  return (
    <div className="font-picker" ref={box}>
      <button type="button" className="font-current" onClick={() => setOpen(!open)} style={{ fontFamily: `"${value}"` }}>
        {value}
        <span className="caret">▾</span>
      </button>
      {!isBundledFont(value) && <p className="muted small-print">This font is on your computer only. It may look different on other computers.</p>}
      {open && (
        <div className="font-menu">
          <input autoFocus placeholder="Search fonts" value={query} onChange={(e) => setQuery(e.target.value)} />
          <div className="font-list">
            {bundled.length > 0 && <p className="font-group">Included with imecon</p>}
            {bundled.map((f) => (
              <button key={f.family} className={`font-item ${f.family === value ? 'active' : ''}`} onClick={() => pick(f.family)}>
                <span style={{ fontFamily: `"${f.family}"` }}>{f.family}</span>
                <small>{f.kind}</small>
              </button>
            ))}
            <p className="font-group">On this computer</p>
            {system === null && <p className="muted small-print">Loading…</p>}
            {system && sys.length === 0 && <p className="muted small-print">No fonts found.</p>}
            {sys.map((f) => (
              <button key={f} className={`font-item ${f === value ? 'active' : ''}`} onClick={() => pick(f)}>
                <span style={{ fontFamily: `"${f}"` }}>{f}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
