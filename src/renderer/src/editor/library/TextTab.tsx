import type { TextStyle } from '@shared/types'
import { newText } from '@/model/factory'
import { useDoc, useDocApi } from '@/store/docStore'

interface Preset {
  label: string
  text: string
  style: Partial<TextStyle>
}

const BASICS: Preset[] = [
  { label: 'Add a heading', text: 'Your heading', style: { fontFamily: 'Baloo 2', fontSizePt: 44, bold: true } },
  { label: 'Add a subheading', text: 'A subheading', style: { fontFamily: 'Nunito', fontSizePt: 26, bold: true } },
  { label: 'Add body text', text: 'Tell the story of this page…', style: { fontFamily: 'Nunito', fontSizePt: 16 } }
]

const FANCY: Preset[] = [
  { label: 'Happy Birthday', text: 'Happy Birthday!', style: { fontFamily: 'Pacifico', fontSizePt: 40, color: '#ff6b57' } },
  { label: 'BIG & BOLD', text: 'WOW!', style: { fontFamily: 'Baloo 2', fontSizePt: 60, bold: true, color: '#ffc94a', outlineWidthMm: 1, outlineColor: '#2b2d42' } },
  { label: 'Handwritten note', text: 'Best day ever', style: { fontFamily: 'Caveat', fontSizePt: 32, color: '#2b2d42' } },
  { label: 'Highlighted label', text: 'Summer 2026', style: { fontFamily: 'Fredoka', fontSizePt: 24, bold: true, color: '#ffffff', highlight: '#7c5cff' } },
  { label: 'Glowing title', text: 'Adventure', style: { fontFamily: 'Lobster', fontSizePt: 44, color: '#ffffff', shadow: true, shadowColor: 'rgba(124,92,255,0.9)' } },
  { label: 'Tall & thin', text: 'ONCE UPON A TIME', style: { fontFamily: 'Amatic SC', fontSizePt: 40, bold: true, color: '#2ec4b6' } }
]

export function TextTab(): React.JSX.Element {
  const api = useDocApi()
  const pageSize = useDoc((s) => s.book!.pageSize)
  const add = (p: Preset): void => {
    const el = newText(pageSize, p.text, p.style)
    api.getState().addElement(el)
    api.getState().setEditingText(el.id)
  }
  const preview = (p: Preset): React.CSSProperties => ({
    fontFamily: `"${p.style.fontFamily}"`,
    fontWeight: p.style.bold ? 700 : 400,
    color: p.style.color === '#ffffff' && !p.style.highlight ? '#7c5cff' : p.style.color,
    background: p.style.highlight ?? undefined,
    WebkitTextStroke: p.style.outlineWidthMm ? `1px ${p.style.outlineColor}` : undefined
  })
  return (
    <div className="library-body">
      <div className="text-presets">
        {BASICS.map((p, i) => (
          <button key={p.label} className={`text-preset basic-${i}`} onClick={() => add(p)} style={{ fontFamily: `"${p.style.fontFamily}"` }}>
            {p.label}
          </button>
        ))}
      </div>
      <h4 className="panel-heading">Styles</h4>
      <div className="text-presets">
        {FANCY.map((p) => (
          <button key={p.label} className="text-preset fancy" onClick={() => add(p)} title={p.label}>
            <span style={preview(p)}>{p.text}</span>
          </button>
        ))}
      </div>
      <p className="muted small-print">Double-click any text on the page to change it.</p>
    </div>
  )
}
