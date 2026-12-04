// A small picture of a page, drawn with the same renderer as covers and exports.
import { useEffect, useState } from 'react'
import type { Asset, Page, PageSize } from '@shared/types'
import { renderPage } from '@/model/render'
import { useLibrary } from '@/store/library'

interface Props {
  page: Pick<Page, 'background' | 'elements'>
  pageSize: PageSize
  assets: Asset[]
  /** Fit inside this box, keeping the page's shape. */
  maxWidth: number
  maxHeight: number
}

// Pages are immutable, so a page object + size always gives the same picture.
const cache = new WeakMap<object, Map<string, string>>()

export function PageThumb({ page, pageSize, assets, maxWidth, maxHeight }: Props): React.JSX.Element {
  const k = Math.min(maxWidth / pageSize.widthMm, maxHeight / pageSize.heightMm)
  const W = Math.round(pageSize.widthMm * k)
  const H = Math.round(pageSize.heightMm * k)
  const stickers = useLibrary((s) => s.stickers)
  // Library stickers load after start-up; include them so thumbnails redraw once they arrive.
  const key = `${W}x${H}:${stickers.length}`
  const [url, setUrl] = useState<string | null>(() => cache.get(page.elements)?.get(key) ?? null)

  useEffect(() => {
    const hit = cache.get(page.elements)?.get(key)
    if (hit && page.background === cache.get(page.elements)?.get('bg')) {
      setUrl(hit)
      return
    }
    let live = true
    const ratio = window.devicePixelRatio || 1
    renderPage({ pageSize, assets }, page, W * ratio, { maxSource: 512 })
      .then((c) => {
        const data = c.toDataURL('image/png')
        let m = cache.get(page.elements)
        if (!m) cache.set(page.elements, (m = new Map()))
        m.set(key, data)
        m.set('bg', page.background)
        if (live) setUrl(data)
      })
      .catch((err) => console.warn('thumbnail failed', err))
    return () => {
      live = false
    }
  }, [page, page.elements, page.background, pageSize, assets, key, W, stickers])

  return (
    <div className="page-thumb" style={{ width: W, height: H, background: page.background }}>
      {url && <img src={url} width={W} height={H} alt="" draggable={false} />}
    </div>
  )
}
