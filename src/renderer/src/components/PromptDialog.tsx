import { useState } from 'react'

interface Props {
  title: string
  label: string
  initial: string
  confirm: string
  onDone(value: string | null): void
}

/** A small "type a name" dialog. */
export function PromptDialog({ title, label, initial, confirm, onDone }: Props): React.JSX.Element {
  const [value, setValue] = useState(initial)
  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onDone(null)}>
      <form
        className="modal small"
        onSubmit={(e) => {
          e.preventDefault()
          if (value.trim()) onDone(value.trim())
        }}
        onKeyDown={(e) => e.key === 'Escape' && onDone(null)}
      >
        <h2>{title}</h2>
        <label className="field">
          <span>{label}</span>
          <input autoFocus value={value} onChange={(e) => setValue(e.target.value)} maxLength={80} onFocus={(e) => e.target.select()} />
        </label>
        <div className="modal-actions">
          <button type="button" className="btn ghost" onClick={() => onDone(null)}>Cancel</button>
          <button type="submit" className="btn primary" disabled={!value.trim()}>{confirm}</button>
        </div>
      </form>
    </div>
  )
}
