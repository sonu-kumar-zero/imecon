import type { FrameElement, PageElement, QuarterTurn, ShapeElement, ShapeKind, StickerElement, TextAlign, TextElement } from '@shared/types'
import { Icon } from '@/components/Icon'
import { defaultFilters, pageSizeLabel } from '@/model/factory'
import { isLineKind } from '@/model/shapes'
import { useDoc, useDocApi } from '@/store/docStore'
import { ColorField, mm, pct, Slider, Toggle } from './controls'
import { FontPicker } from './FontPicker'

const BACKGROUNDS = ['#ffffff', '#fff8f0', '#fdecef', '#fff3c4', '#e3f6f1', '#e6efff', '#efe8ff', '#2b2d42']

export function PropertiesPanel(): React.JSX.Element {
  const el = useDoc((s) => s.book?.pages.find((p) => p.id === s.currentPageId)?.elements.find((e) => e.id === s.selectedId))
  return (
    <aside className="panel properties">
      {!el && <PageProps />}
      {el?.type === 'frame' && <FrameProps frame={el} />}
      {el?.type === 'text' && <TextProps el={el} />}
      {el?.type === 'shape' && <ShapeProps el={el} />}
      {el?.type === 'sticker' && <StickerProps el={el} />}
      {el && <Arrange el={el} />}
    </aside>
  )
}

function PageProps(): React.JSX.Element {
  const api = useDocApi()
  const book = useDoc((s) => s.book!)
  const mode = useDoc((s) => s.mode)
  const page = useDoc((s) => s.book?.pages.find((p) => p.id === s.currentPageId))
  if (!page) return <></>
  const setBackground = (c: string): void => api.getState().setBackground(c)
  const index = book.pages.indexOf(page) + 1
  const photos = book.assets.filter((a) => a.kind !== 'sticker').length
  return (
    <>
      <section>
        <h3>{mode === 'template' ? 'Template' : `Page ${index}`}</h3>
        <div className="field">
          <span>Background</span>
          <div className="swatches">
            {BACKGROUNDS.map((c) => (
              <button key={c} className={`swatch ${page.background === c ? 'active' : ''}`} style={{ background: c }} onClick={() => setBackground(c)} title={c} />
            ))}
            <input type="color" className="swatch color-input" value={page.background} onChange={(e) => setBackground(e.target.value)} title="Pick any colour" />
          </div>
        </div>
      </section>
      {mode === 'book' ? (
        <>
          <section>
            <h3>Book</h3>
            <p className="muted">{pageSizeLabel(book.pageSize)}</p>
            <p className="muted">
              {book.pages.length} {book.pages.length === 1 ? 'page' : 'pages'} · {photos} {photos === 1 ? 'photo' : 'photos'}
            </p>
          </section>
          <section className="tips">
            <h3>Tips</h3>
            <ul>
              <li>Pick a layout from <b>Layouts</b> on the left.</li>
              <li>Drag photos onto frames, or onto empty space to add a new frame.</li>
              <li>Double-click a photo to move and zoom it, or text to type.</li>
            </ul>
          </section>
        </>
      ) : (
        <section className="tips">
          <h3>Tips</h3>
          <ul>
            <li>Add photo frames, text, shapes and stickers from the left.</li>
            <li>Frames stay empty in a template; photos are added in each book.</li>
            <li>Templates fit any page size. Try the size buttons at the top.</li>
          </ul>
        </section>
      )}
    </>
  )
}

function FrameProps({ frame }: { frame: FrameElement }): React.JSX.Element {
  const api = useDocApi()
  const s = api.getState()
  const cropping = useDoc((st) => st.cropId === frame.id)
  const isTemplate = useDoc((st) => st.mode === 'template')
  const img = frame.image
  const id = frame.id
  const turn = (d: number): QuarterTurn => (((((img?.rotation ?? 0) + d) % 360) + 360) % 360) as QuarterTurn

  return (
    <>
      {!isTemplate && (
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
      )}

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
        <Slider label="Border" value={frame.style.borderWidthMm} min={0} max={12} step={0.5} format={mm}
          onChange={(v) => s.updateStyle(id, { borderWidthMm: v }, 'border')} />
        {frame.style.borderWidthMm > 0 && (
          <ColorField label="Border colour" value={frame.style.borderColor} onChange={(v) => s.updateStyle(id, { borderColor: v }, 'borderColor')} />
        )}
        <Slider label="Rounded corners" value={frame.style.radiusMm} min={0} max={60} step={1} format={mm}
          onChange={(v) => s.updateStyle(id, { radiusMm: v }, 'radius')} />
        <div className="chips">
          <Toggle label="Shadow" checked={frame.style.shadow} onChange={(v) => s.updateStyle(id, { shadow: v })} />
        </div>
      </section>
    </>
  )
}

function TextProps({ el }: { el: TextElement }): React.JSX.Element {
  const api = useDocApi()
  const st = el.style
  const set = (patch: Partial<TextElement['style']>, key?: string): void =>
    api.getState().edit<TextElement>(el.id, (t) => Object.assign(t.style, patch), key)
  const aligns: { a: TextAlign; icon: 'alignLeft' | 'alignCenter' | 'alignRight' }[] = [
    { a: 'left', icon: 'alignLeft' },
    { a: 'center', icon: 'alignCenter' },
    { a: 'right', icon: 'alignRight' }
  ]
  return (
    <>
      <section>
        <h3>Text</h3>
        <button className="btn block" onClick={() => api.getState().setEditingText(el.id)}>
          <Icon name="text" /> Edit text
        </button>
        <div className="field">
          <span>Font</span>
          <FontPicker value={st.fontFamily} onChange={(f) => set({ fontFamily: f })} />
        </div>
        <Slider label="Size" value={st.fontSizePt} min={6} max={160} step={1} format={(v) => `${Math.round(v)} pt`}
          onChange={(v) => set({ fontSizePt: v }, 'fontSize')} />
        <ColorField label="Colour" value={st.color} onChange={(v) => set({ color: v }, 'color')} />
        <div className="button-row">
          <button className={`icon-btn ${st.bold ? 'on' : ''}`} title="Bold" onClick={() => set({ bold: !st.bold })}><Icon name="bold" /></button>
          <button className={`icon-btn ${st.italic ? 'on' : ''}`} title="Italic" onClick={() => set({ italic: !st.italic })}><Icon name="italic" /></button>
          <span className="row-gap" />
          {aligns.map(({ a, icon }) => (
            <button key={a} className={`icon-btn ${st.align === a ? 'on' : ''}`} title={`Align ${a}`} onClick={() => set({ align: a })}><Icon name={icon} /></button>
          ))}
        </div>
        <Slider label="Line spacing" value={st.lineHeight} min={0.8} max={2.5} step={0.05} format={(v) => v.toFixed(2)}
          onChange={(v) => set({ lineHeight: v }, 'lineHeight')} />
      </section>
      <section>
        <h3>Effects</h3>
        <Slider label="Outline" value={st.outlineWidthMm} min={0} max={3} step={0.1} format={mm} onChange={(v) => set({ outlineWidthMm: v }, 'outline')} />
        {st.outlineWidthMm > 0 && <ColorField label="Outline colour" value={st.outlineColor} onChange={(v) => set({ outlineColor: v }, 'outlineColor')} />}
        <div className="chips">
          <Toggle label="Shadow" checked={st.shadow} onChange={(v) => set({ shadow: v })} />
          <Toggle label="Highlight" checked={!!st.highlight} onChange={(v) => set({ highlight: v ? '#fff3c4' : null })} />
        </div>
        {st.shadow && <ColorField label="Shadow colour" value={/^#/.test(st.shadowColor) ? st.shadowColor : '#000000'} onChange={(v) => set({ shadowColor: v }, 'shadowColor')} />}
        {st.highlight && <ColorField label="Highlight colour" value={st.highlight} onChange={(v) => set({ highlight: v }, 'highlight')} />}
      </section>
    </>
  )
}

function ShapeProps({ el }: { el: ShapeElement }): React.JSX.Element {
  const api = useDocApi()
  const st = el.style
  const line = isLineKind(el.kind)
  const set = (patch: Partial<ShapeElement['style']>, key?: string): void =>
    api.getState().edit<ShapeElement>(el.id, (s) => Object.assign(s.style, patch), key)
  const setKind = (kind: ShapeKind): void => api.getState().edit<ShapeElement>(el.id, (s) => void (s.kind = kind))
  return (
    <section>
      <h3>{line ? 'Line' : 'Shape'}</h3>
      {line ? (
        <>
          <div className="chips">
            <Toggle label="Line" checked={el.kind === 'line'} onChange={() => setKind('line')} />
            <Toggle label="Arrow" checked={el.kind === 'arrow'} onChange={() => setKind('arrow')} />
            <Toggle label="Both ends" checked={el.kind === 'doubleArrow'} onChange={() => setKind('doubleArrow')} />
          </div>
          <ColorField label="Colour" value={st.stroke ?? '#2b2d42'} onChange={(v) => set({ stroke: v }, 'stroke')} />
          <Slider label="Thickness" value={st.strokeWidthMm} min={0.2} max={8} step={0.1} format={mm} onChange={(v) => set({ strokeWidthMm: v }, 'strokeWidth')} />
        </>
      ) : (
        <>
          <ColorField label="Fill" value={st.fill} onChange={(v) => set({ fill: v }, 'fill')} onClear={() => set({ fill: null })} />
          <ColorField label="Outline" value={st.stroke} onChange={(v) => set({ stroke: v }, 'stroke')} onClear={() => set({ stroke: null })} />
          {st.stroke && (
            <Slider label="Outline width" value={st.strokeWidthMm} min={0.2} max={8} step={0.1} format={mm} onChange={(v) => set({ strokeWidthMm: v }, 'strokeWidth')} />
          )}
        </>
      )}
      <div className="chips">
        <Toggle label="Dashed" checked={st.dashed} onChange={(v) => set({ dashed: v })} />
      </div>
      <Slider label="Opacity" value={st.opacity} min={0.05} max={1} step={0.01} format={(v) => `${Math.round(v * 100)}%`} onChange={(v) => set({ opacity: v }, 'opacity')} />
    </section>
  )
}

function StickerProps({ el }: { el: StickerElement }): React.JSX.Element {
  const api = useDocApi()
  const edit = (fn: (s: StickerElement) => void, key?: string): void => api.getState().edit<StickerElement>(el.id, fn, key)
  return (
    <section>
      <h3>Sticker</h3>
      <Slider label="Opacity" value={el.opacity} min={0.05} max={1} step={0.01} format={(v) => `${Math.round(v * 100)}%`}
        onChange={(v) => edit((s) => void (s.opacity = v), 'opacity')} />
      <div className="button-row">
        <button className={`icon-btn ${el.flipX ? 'on' : ''}`} title="Flip" onClick={() => edit((s) => void (s.flipX = !s.flipX))}><Icon name="flipH" /></button>
      </div>
    </section>
  )
}

function Arrange({ el }: { el: PageElement }): React.JSX.Element {
  const s = useDocApi().getState()
  return (
    <section>
      <h3>Arrange</h3>
      <div className="button-row">
        <button className="btn small" onClick={() => s.reorderElement(el.id, 'front')}><Icon name="front" /> Front</button>
        <button className="btn small" onClick={() => s.reorderElement(el.id, 'back')}><Icon name="back" /> Back</button>
        <button className="btn small" onClick={() => s.duplicateElement(el.id)} title="Duplicate (Ctrl+D)"><Icon name="duplicate" /> Copy</button>
        <button className="btn small danger" onClick={() => s.deleteElement(el.id)}><Icon name="trash" /> Delete</button>
      </div>
    </section>
  )
}
