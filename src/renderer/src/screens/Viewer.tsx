// Flipbook viewer: the book as two-page spreads with page-curl turning.
import { useCallback, useEffect, useRef, useState } from 'react'
import { useStore } from 'zustand'
import { PageFlip } from 'page-flip'
import { Icon } from '@/components/Icon'
import { renderPage } from '@/model/render'
import { playPageTurn } from '@/model/sound'
import { useApp } from '@/store/app'
import { bookStore } from '@/store/docStore'

const SPEEDS = [3, 5, 8]
const CONTROLS_H = 76
const SIDE_PAD = 48

/** Size of one page that fits two side by side in the given area. */
function fitPage(areaW: number, areaH: number, wMm: number, hMm: number): { w: number; h: number } {
  const h = Math.max(100, Math.min(areaH, ((areaW / 2) * hMm) / wMm))
  return { w: Math.round((h * wMm) / hMm), h: Math.round(h) }
}

/**
 * page-flip's canvas renderer paints its whole canvas white every frame, so the empty
 * side next to the cover (and after the last page) shows as a blank page. Clear it to
 * transparent instead, and leave out the spine shadow when only one side has a page.
 */
function transparentBackground(pf: PageFlip): void {
  type CanvasRender = {
    ctx: CanvasRenderingContext2D
    canvas: HTMLCanvasElement
    leftPage: unknown
    rightPage: unknown
    clear(): void
    drawBookShadow(): void
  }
  const r = pf.getRender() as unknown as CanvasRender
  r.clear = function (this: CanvasRender) {
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height)
  }
  const spine = r.drawBookShadow
  r.drawBookShadow = function (this: CanvasRender) {
    if (this.leftPage && this.rightPage) spine.call(this)
  }
}

export function Viewer(): React.JSX.Element {
  const book = useStore(bookStore, (s) => s.book)!
  const startIndex = useStore(bookStore, (s) => Math.max(0, s.book?.pages.findIndex((p) => p.id === s.currentPageId) ?? 0))
  const rootRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const flipRef = useRef<PageFlip | null>(null)
  const [images, setImages] = useState<string[] | null>(null)
  const [rendered, setRendered] = useState(0)
  const [page, setPage] = useState(startIndex)
  const [area, setArea] = useState({ w: window.innerWidth, h: window.innerHeight })
  const [slideshow, setSlideshow] = useState(false)
  const [speed, setSpeed] = useState(5)
  const [sound, setSound] = useState(() => localStorage.getItem('imecon.viewer.sound') !== 'off')
  const [fullscreen, setFullscreen] = useState(false)
  const pageRef = useRef(page)
  pageRef.current = page
  const soundRef = useRef(sound)
  soundRef.current = sound
  const { widthMm, heightMm } = book.pageSize
  const total = book.pages.length

  // With the cover on its own, the last view is reached when no page is left after this spread.
  const atEnd = total <= 1 || (page > 0 && page >= total - 2)

  const close = useCallback((): void => {
    if (document.fullscreenElement) document.exitFullscreen()
    useApp.getState().go('editor')
  }, [])

  // Draw every page once, large enough to stay sharp in fullscreen.
  useEffect(() => {
    let live = true
    const ratio = window.devicePixelRatio || 1
    const big = fitPage(window.screen.width - SIDE_PAD * 2, window.screen.height - CONTROLS_H, widthMm, heightMm)
    const widthPx = Math.min(2000, big.w * ratio)
    ;(async () => {
      const urls: string[] = []
      for (const p of book.pages) {
        const c = await renderPage(book, p, widthPx, { placeholders: false, maxSource: 2400 })
        urls.push(c.toDataURL('image/jpeg', 0.9))
        if (!live) return
        setRendered(urls.length)
      }
      if (live) setImages(urls)
    })()
    return () => {
      live = false
    }
  }, [book, widthMm, heightMm])

  // Track the space available for the book.
  useEffect(() => {
    const el = stageRef.current
    if (!el) return
    const ro = new ResizeObserver(() => setArea({ w: el.clientWidth, h: el.clientHeight }))
    ro.observe(el)
    return () => ro.disconnect()
  }, [images])

  // (Re)build the flipbook whenever the pages or the available size change.
  const size = fitPage(area.w - SIDE_PAD * 2, area.h - 24, widthMm, heightMm)
  useEffect(() => {
    const holder = stageRef.current?.querySelector<HTMLDivElement>('.flip-holder')
    if (!images || !holder) return
    const inner = document.createElement('div')
    holder.replaceChildren(inner)
    const pf = new PageFlip(inner, {
      width: size.w,
      height: size.h,
      size: 'fixed',
      showCover: true,
      usePortrait: false,
      drawShadow: true,
      maxShadowOpacity: 0.45,
      flippingTime: 900,
      mobileScrollSupport: false,
      showPageCorners: true,
      startPage: Math.min(pageRef.current, images.length - 1)
    })
    pf.loadFromImages(images)
    transparentBackground(pf)
    pf.on('flip', (e) => setPage(e.data))
    pf.on('changeState', (e) => {
      if (e.data === 'flipping' && soundRef.current) playPageTurn()
    })
    flipRef.current = pf
    return () => {
      flipRef.current = null
      pf.destroy()
    }
  }, [images, size.w, size.h])
  const next = (): void => flipRef.current?.flipNext()
  const prev = (): void => flipRef.current?.flipPrev()

  // Slideshow: turn a page every few seconds, stop at the end.
  useEffect(() => {
    if (!slideshow) return
    const t = setInterval(() => {
      const pf = flipRef.current
      if (!pf) return
      const i = pf.getCurrentPageIndex()
      if (pf.getPageCount() <= 1 || (i > 0 && i >= pf.getPageCount() - 2)) setSlideshow(false)
      else pf.flipNext()
    }, speed * 1000)
    return () => clearInterval(t)
  }, [slideshow, speed])

  const toggleFullscreen = useCallback((): void => {
    if (document.fullscreenElement) document.exitFullscreen()
    else rootRef.current?.requestFullscreen()
  }, [])

  useEffect(() => {
    const onFs = (): void => setFullscreen(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', onFs)
    return () => document.removeEventListener('fullscreenchange', onFs)
  }, [])

  // Keyboard: arrows/space/page keys turn pages, F = fullscreen, Esc = back.
  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      const pf = flipRef.current
      switch (e.key) {
        case 'ArrowRight':
        case 'PageDown':
        case ' ':
          e.preventDefault()
          pf?.flipNext()
          break
        case 'ArrowLeft':
        case 'PageUp':
          e.preventDefault()
          pf?.flipPrev()
          break
        case 'Home':
          pf?.turnToPage(0)
          setPage(0)
          break
        case 'End':
          pf?.turnToPage(total - 1)
          setPage(total - 1)
          break
        case 'f':
        case 'F':
          toggleFullscreen()
          break
        case 'Escape':
          if (!document.fullscreenElement) close()
          break
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [total, toggleFullscreen, close])

  // Touchpad: a sideways two-finger swipe turns the page.
  const swipe = useRef({ dx: 0, lockedUntil: 0 })
  const onWheel = (e: React.WheelEvent): void => {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return
    const s = swipe.current
    const now = Date.now()
    if (now < s.lockedUntil) return
    s.dx += e.deltaX
    if (Math.abs(s.dx) > 80) {
      if (s.dx > 0) next()
      else prev()
      s.dx = 0
      s.lockedUntil = now + 900
    }
  }

  const label =
    page === 0 ? 'Cover' : page + 1 >= total ? `Page ${total}` : `Pages ${page + 1}–${Math.min(page + 2, total)}`

  return (
    <div className={`viewer ${fullscreen ? 'is-fullscreen' : ''}`} ref={rootRef}>
      <div className="viewer-stage" ref={stageRef} onWheel={onWheel}>
        {!images && (
          <div className="viewer-loading">
            <div className="progress">
              <div className="progress-bar" style={{ width: `${(rendered / total) * 100}%` }} />
              <span>Preparing pages… {rendered} of {total}</span>
            </div>
          </div>
        )}
        <div className="flip-holder" style={{ width: size.w * 2, height: size.h }} />
      </div>

      <div className="viewer-controls">
        <button className="btn ghost light" onClick={close} title="Back to the editor (Esc)">
          <Icon name="chevronLeft" /> Back
        </button>
        <span className="viewer-title">{book.title}</span>
        <div className="toolbar-spacer" />
        <button className="icon-btn light" onClick={prev} disabled={page === 0} title="Previous (←)"><Icon name="chevronLeft" /></button>
        <span className="viewer-page">{label}</span>
        <button className="icon-btn light" onClick={next} disabled={atEnd} title="Next (→)"><Icon name="chevronRight" /></button>
        <div className="toolbar-spacer" />
        <button className={`btn small ${slideshow ? 'primary' : 'ghost light'}`} onClick={() => setSlideshow(!slideshow)} title="Turn pages automatically">
          <Icon name={slideshow ? 'pause' : 'play'} /> {slideshow ? 'Stop' : 'Slideshow'}
        </button>
        <select className="speed-select" value={speed} onChange={(e) => setSpeed(Number(e.target.value))} title="Seconds per spread">
          {SPEEDS.map((s) => <option key={s} value={s}>{s} s</option>)}
        </select>
        <button className="icon-btn light" title={sound ? 'Mute page sound' : 'Turn page sound on'}
          onClick={() => {
            localStorage.setItem('imecon.viewer.sound', sound ? 'off' : 'on')
            setSound(!sound)
          }}>
          <Icon name={sound ? 'sound' : 'mute'} />
        </button>
        <button className="icon-btn light" onClick={toggleFullscreen} title="Fullscreen (F)"><Icon name={fullscreen ? 'shrink' : 'expand'} /></button>
      </div>
    </div>
  )
}
