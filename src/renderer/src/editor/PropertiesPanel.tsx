import type { FrameElement, QuarterTurn } from '@shared/types'
import { Icon } from '@/components/Icon'
import { defaultFilters, pageSizeLabel } from '@/model/factory'
import { useBook } from '@/store/bookStore'

const BACKGROUNDS = ['#ffffff', '#fff8f0', '#fdecef', '#fff3c4', '#e3f6f1', '#e6efff', '#efe8ff', '#2b2d42']

function Slider(props: {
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

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange(v: boolean): void }): React.JSX.Element {
  return (
    <button type="button" className={`chip ${checked ? 'on' : ''}`} onClick={() => onChange(!checked)} aria-pressed={checked}>
      {label}
    </button>
  )
}

const pct = (v: number): string => `${v > 0 ? '+' : ''}${Math.round(v * 100)}`

export function PropertiesPanel(): React.JSX.Element {
  const frame = useBook((s) => {
    const page = s.book?.pages.find((p) => p.id === s.currentPageId)
    return page?.elements.find((e) => e.id === s.selectedId) as FrameElement | undefined
  })
  return <aside className="panel properties">{frame ? <FrameProps frame={frame} /> : <PageProps />}</aside>
}

function PageProps(): React.JSX.Element {
  const book = useBook((s) => s.book)!
  const page = useBook((s) => s.book?.pages.find((p) => p.id === s.currentPageId))
  const setBackground = useBook((s) => s.setBackground)
  if (!page) return <></>
  const index = book.pages.indexOf(page) + 1
  return (
    <>
      <section>
        <h3>Page {index}</h3>
        <div className="field">
          <span>Background</span>
          <div className="swatches">
            {BACKGROUNDS.map((c) => (
              <button key={c} className={`swatch ${page.background === c ? 'active' : ''}`} style={{ background: c }}
                onClick={() => setBackground(c)} title={c} />
            ))}
            <input type="color" className="swatch color-input" value={page.background} onChange={(e) => setBackground(e.target.value)} title="Pick any colour" />
          </div>
        </div>
      </section>
      <section>
        <h3>Book</h3>
        <p className="muted">{pageSizeLabel(book.pageSize)}</p>
        <p className="muted">
          {book.pages.length} {book.pages.length === 1 ? 'page' : 'pages'} · {book.assets.length} {book.assets.length === 1 ? 'photo' : 'photos'}
        </p>
      </section>
      <section className="tips">
        <h3>Tips</h3>
        <ul>
          <li>Pick a layout from <b>Layouts</b> on the left.</li>
          <li>Drag photos onto frames, or onto empty space to add a new frame.</li>
          <li>Double-click a photo to move and zoom it inside its frame.</li>
        </ul>
      </section>
    </>
  )
}

function FrameProps({ frame }: { frame: FrameElement }): React.JSX.Element {
  const s = useBook.getState()
  const cropping = useBook((st) => st.cropId === frame.id)
  const img = frame.image
  const id = frame.id
  const turn = (d: number): QuarterTurn => ((((img?.rotation ?? 0) + d) % 360) + 360) % 360 as QuarterTurn

  return (
    <>
      <section>
        <h3>Photo</h3>
        {img ? (
          <>
            <button className={`btn block ${cropping ? 'primary' : ''}`} onClick={() => s.setCrop(cropping ? null : id)}>
              <Icon name={cropping ? 'check' : 'crop'} /> {cropping ? 'Done adjusting' : 'Move & zoom photo'}
            </button>
            <Slider label="Zoom" value={img.zoom} min={1} max={8} step={0.01} format={(v) => `${v.toFixed(1)}×`}
              onChange={(v) => s.updateImage(id, { zoom: v }, 'zoom')} />
            <div className="button-row">
              <button className="icon-btn" title="Rotate left" onClick={() => s.updateImage(id, { rotation: turn(-90), zoom: 1, cx: 0.5, cy: 0.5 })}><Icon name="rotateL" /></button>
              <button className="icon-btn" title="Rotate right" onClick={() => s.updateImage(id, { rotation: turn(90), zoom: 1, cx: 0.5, cy: 0.5 })}><Icon name="rotateR" /></button>
              <button className={`icon-btn ${img.flipX ? 'on' : ''}`} title="Flip horizontally" onClick={() => s.updateImage(id, { flipX: !img.flipX })}><Icon name="flipH" /></button>
              <button className={`icon-btn ${img.flipY ? 'on' : ''}`} title="Flip vertically" onClick={() => s.updateImage(id, { flipY: !img.flipY })}><Icon name="flipV" /></button>
              <button className="icon-btn" title="Remove photo from frame" onClick={() => s.removeImage(id)}><Icon name="trash" /></button>
            </div>
          </>
        ) : (
          <p className="muted">Drag a photo from the left onto this frame.</p>
        )}
      </section>

      {img && (
        <section>
          <h3>Filters</h3>
          <div className="chips">
            <Toggle label="Black & white" checked={img.filters.grayscale} onChange={(v) => s.updateImage(id, { filters: { ...img.filters, grayscale: v } })} />
            <Toggle label="Sepia" checked={img.filters.sepia} onChange={(v) => s.updateImage(id, { filters: { ...img.filters, sepia: v } })} />
          </div>
          <Slider label="Brightness" value={img.filters.brightness} min={-1} max={1} step={0.01} format={pct}
            onChange={(v) => s.updateImage(id, { filters: { ...img.filters, brightness: v } }, 'brightness')} />
          <Slider label="Contrast" value={img.filters.contrast} min={-1} max={1} step={0.01} format={pct}
            onChange={(v) => s.updateImage(id, { filters: { ...img.filters, contrast: v } }, 'contrast')} />
          <button className="btn small ghost" onClick={() => s.updateImage(id, { filters: defaultFilters() })}>Reset filters</button>
        </section>
      )}

      <section>
        <h3>Frame style</h3>
        <Slider label="Border" value={frame.style.borderWidthMm} min={0} max={12} step={0.5} format={(v) => `${v} mm`}
          onChange={(v) => s.updateStyle(id, { borderWidthMm: v }, 'border')} />
        {frame.style.borderWidthMm > 0 && (
          <label className="field inline">
            <span>Border colour</span>
            <input type="color" value={frame.style.borderColor} onChange={(e) => s.updateStyle(id, { borderColor: e.target.value }, 'borderColor')} />
          </label>
        )}
        <Slider label="Rounded corners" value={frame.style.radiusMm} min={0} max={60} step={1} format={(v) => `${v} mm`}
          onChange={(v) => s.updateStyle(id, { radiusMm: v }, 'radius')} />
        <div className="chips">
          <Toggle label="Shadow" checked={frame.style.shadow} onChange={(v) => s.updateStyle(id, { shadow: v })} />
        </div>
      </section>

      <section>
        <h3>Arrange</h3>
        <div className="button-row">
          <button className="btn small" onClick={() => s.reorderElement(id, 'front')}><Icon name="front" /> Front</button>
          <button className="btn small" onClick={() => s.reorderElement(id, 'back')}><Icon name="back" /> Back</button>
          <button className="btn small danger" onClick={() => s.deleteElement(id)}><Icon name="trash" /> Delete</button>
        </div>
      </section>
    </>
  )
}
