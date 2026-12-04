import { useState } from 'react'
import { Icon } from '@/components/Icon'
import { BLEED_MM, parsePageRange, PDF_DPI, type ImageOptions, type PdfOptions } from '@/model/export'
import { useDoc } from '@/store/docStore'
import { exportBookImages, exportBookPdf } from '@/store/io'

type Kind = 'pdf' | 'images'
type PageChoice = 'all' | 'current' | 'range'

const SIZES: { label: string; value: number | 'print' }[] = [
  { label: '1080 px', value: 1080 },
  { label: '2048 px', value: 2048 },
  { label: '4096 px', value: 4096 },
  { label: 'Print (300 dpi)', value: 'print' }
]

export function ExportDialog({ onClose }: { onClose(): void }): React.JSX.Element {
  const book = useDoc((s) => s.book!)
  const currentIndex = useDoc((s) => s.book!.pages.findIndex((p) => p.id === s.currentPageId))
  const [kind, setKind] = useState<Kind>('pdf')
  const [pdf, setPdf] = useState<PdfOptions>({ quality: 'print', bleed: false, cropMarks: false })
  const [format, setFormat] = useState<ImageOptions['format']>('png')
  const [quality, setQuality] = useState(0.9)
  const [pageChoice, setPageChoice] = useState<PageChoice>('all')
  const [range, setRange] = useState(`1-${book.pages.length}`)
  const [size, setSize] = useState<number | 'print'>(2048)
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null)
  const [result, setResult] = useState<{ path: string; text: string } | null>(null)
  const [error, setError] = useState<string | null>(null)

  const n = book.pages.length
  const pages =
    pageChoice === 'all' ? book.pages.map((_, i) => i) : pageChoice === 'current' ? [Math.max(0, currentIndex)] : parsePageRange(range, n)
  const busy = progress !== null
  const printPx = Math.round((book.pageSize.widthMm * 300) / 25.4)

  const run = async (): Promise<void> => {
    setError(null)
    setResult(null)
    setProgress({ done: 0, total: kind === 'pdf' ? n : pages?.length ?? 0 })
    const onProgress = (done: number, total: number): void => setProgress({ done, total })
    try {
      if (kind === 'pdf') {
        const path = await exportBookPdf(pdf, onProgress)
        if (path) setResult({ path, text: `Saved a ${n}-page PDF.` })
      } else if (pages) {
        const path = await exportBookImages({ format, quality, pages, size }, onProgress)
        if (path) setResult({ path, text: `Saved ${pages.length} ${pages.length === 1 ? 'image' : 'images'}.` })
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setProgress(null)
    }
  }

  return (
    <div className="modal-backdrop" onMouseDown={(e) => !busy && e.target === e.currentTarget && onClose()}>
      <div className="modal export-modal" onKeyDown={(e) => e.key === 'Escape' && !busy && onClose()}>
        <h2>Export</h2>
        <div className="segmented wide">
          <button className={kind === 'pdf' ? 'active' : ''} onClick={() => setKind('pdf')} disabled={busy}>PDF</button>
          <button className={kind === 'images' ? 'active' : ''} onClick={() => setKind('images')} disabled={busy}>Images (PNG / JPG)</button>
        </div>

        {kind === 'pdf' ? (
          <>
            <div className="field">
              <span>Quality</span>
              <div className="choice-row">
                <Choice active={pdf.quality === 'print'} title="Print" sub={`${PDF_DPI.print} dpi · best for printing · larger file`} onClick={() => setPdf({ ...pdf, quality: 'print' })} />
                <Choice active={pdf.quality === 'screen'} title="Screen" sub={`${PDF_DPI.screen} dpi · for sharing · smaller file`} onClick={() => setPdf({ ...pdf, quality: 'screen' })} />
              </div>
            </div>
            <div className="field">
              <span>For a print shop</span>
              <label className="check">
                <input type="checkbox" checked={pdf.bleed} onChange={(e) => setPdf({ ...pdf, bleed: e.target.checked })} />
                <span><b>Bleed</b> — add {BLEED_MM} mm around each page; photos and colours at the edge run into it so no white edge shows after cutting</span>
              </label>
              <label className="check">
                <input type="checkbox" checked={pdf.cropMarks} onChange={(e) => setPdf({ ...pdf, cropMarks: e.target.checked })} />
                <span><b>Crop marks</b> — small lines at the corners showing where to cut</span>
              </label>
            </div>
            <p className="muted small-print">All {n} pages · empty photo frames are left out.</p>
          </>
        ) : (
          <>
            <div className="field">
              <span>Format</span>
              <div className="choice-row">
                <Choice active={format === 'png'} title="PNG" sub="Best quality, larger files" onClick={() => setFormat('png')} />
                <Choice active={format === 'jpg'} title="JPG" sub="Smaller files, good for sharing" onClick={() => setFormat('jpg')} />
              </div>
              {format === 'jpg' && (
                <label className="slider">
                  <span className="slider-label">JPG quality<output>{Math.round(quality * 100)}%</output></span>
                  <input type="range" min={0.5} max={1} step={0.01} value={quality} onChange={(e) => setQuality(Number(e.target.value))} />
                </label>
              )}
            </div>
            <div className="field">
              <span>Pages</span>
              <div className="chips">
                <button className={`chip ${pageChoice === 'all' ? 'on' : ''}`} onClick={() => setPageChoice('all')}>All {n}</button>
                <button className={`chip ${pageChoice === 'current' ? 'on' : ''}`} onClick={() => setPageChoice('current')}>This page ({currentIndex + 1})</button>
                <button className={`chip ${pageChoice === 'range' ? 'on' : ''}`} onClick={() => setPageChoice('range')}>Pages…</button>
                {pageChoice === 'range' && <input className="range-input" value={range} onChange={(e) => setRange(e.target.value)} placeholder="e.g. 2-5, 8" />}
              </div>
              {pageChoice === 'range' && !pages && <p className="error">Use page numbers from 1 to {n}, like “2-5, 8”.</p>}
            </div>
            <div className="field">
              <span>Image width</span>
              <div className="chips">
                {SIZES.map((s) => (
                  <button key={s.label} className={`chip ${size === s.value ? 'on' : ''}`} onClick={() => setSize(s.value)}>
                    {s.value === 'print' ? `Print · ${printPx} px` : s.label}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        {progress && (
          <div className="progress">
            <div className="progress-bar" style={{ width: `${progress.total ? (progress.done / progress.total) * 100 : 0}%` }} />
            <span>Page {Math.min(progress.done + 1, progress.total)} of {progress.total}…</span>
          </div>
        )}
        {result && (
          <p className="note">
            {result.text}{' '}
            <button className="link-btn" onClick={() => window.imecon.showInFolder(result.path)}>Show in folder</button>
          </p>
        )}
        {error && <p className="error">Export failed: {error}</p>}

        <div className="modal-actions">
          <button className="btn ghost" onClick={onClose} disabled={busy}>Close</button>
          <button className="btn primary" onClick={run} disabled={busy || (kind === 'images' && !pages?.length)}>
            <Icon name="save" /> {kind === 'pdf' ? 'Export PDF…' : 'Export images…'}
          </button>
        </div>
      </div>
    </div>
  )
}

function Choice({ active, title, sub, onClick }: { active: boolean; title: string; sub: string; onClick(): void }): React.JSX.Element {
  return (
    <button type="button" className={`choice ${active ? 'active' : ''}`} onClick={onClick}>
      <b>{title}</b>
      <small>{sub}</small>
    </button>
  )
}
