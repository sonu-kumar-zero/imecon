// Small form controls used by the properties panel.
export function Slider(props: {
  label: string
  value: number
  min: number
  max: number
  step: number
  format?: (v: number) => string
  onChange(v: number): void
}): React.JSX.Element {
  const { label, value, min, max, step, format, onChange } = props
  return (
    <label className="slider">
      <span className="slider-label">
        {label}
        <output>{format ? format(value) : value}</output>
      </span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </label>
  )
}

export function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange(v: boolean): void }): React.JSX.Element {
  return (
    <button type="button" className={`chip ${checked ? 'on' : ''}`} onClick={() => onChange(!checked)} aria-pressed={checked}>
      {label}
    </button>
  )
}

/** Colour picker; with onClear it can also be switched off ("none"). */
export function ColorField(props: { label: string; value: string | null; onChange(v: string): void; onClear?: () => void }): React.JSX.Element {
  const { label, value, onChange, onClear } = props
  const hex = value && /^#[0-9a-f]{6}$/i.test(value) ? value : '#000000'
  return (
    <div className="field inline color-field">
      <span>{label}</span>
      <div className="color-controls">
        {onClear && (
          <button type="button" className={`chip small ${value ? '' : 'on'}`} onClick={() => (value ? onClear() : onChange('#ffc94a'))}>
            {value ? 'None' : 'Off'}
          </button>
        )}
        {value !== null && <input type="color" value={hex} onChange={(e) => onChange(e.target.value)} />}
      </div>
    </div>
  )
}

export const pct = (v: number): string => `${v > 0 ? '+' : ''}${Math.round(v * 100)}`
export const mm = (v: number): string => `${v} mm`
