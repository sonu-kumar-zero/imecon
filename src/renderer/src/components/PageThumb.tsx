// A lightweight HTML rendering of a page, for the page strip, templates and previews.
import type { Asset, FrameElement, Page, PageSize, TemplateElement } from '@shared/types'
import { assetUrl } from '@/model/factory'
import { imageLayout, localScale } from '@/model/geometry'
import { cssFilter } from '@/model/images'

interface Props {
  page: Pick<Page, 'background'> & { elements: (FrameElement | TemplateElement)[] }
  pageSize: PageSize
  assets: Asset[]
  /** Fit inside this box, keeping the page's shape. */
  maxWidth: number
  maxHeight: number
}

export function PageThumb({ page, pageSize, assets, maxWidth, maxHeight }: Props): React.JSX.Element {
  const k = Math.min(maxWidth / pageSize.widthMm, maxHeight / pageSize.heightMm)
  const W = pageSize.widthMm * k
  const H = pageSize.heightMm * k
  return (
    <div className="page-thumb" style={{ width: W, height: H, background: page.background }}>
      {page.elements.map((el, i) => {
        const fw = el.w * W
        const fh = el.h * H
        const r = el.style.radiusMm * k
        const bw = el.style.borderWidthMm * k
        const image = 'image' in el ? el.image : null
        const asset = image && assets.find((a) => a.id === image.assetId)
        let img: React.JSX.Element | null = null
        if (image && asset) {
          const l = imageLayout(fw, fh, asset.width, asset.height, image)
          const { sx, sy } = localScale(image)
          img = (
            <img
              src={assetUrl(asset)}
              draggable={false}
              loading="lazy"
              alt=""
              style={{
                position: 'absolute',
                left: l.gx + l.dispW / 2 - l.drawW / 2,
                top: l.gy + l.dispH / 2 - l.drawH / 2,
                width: l.drawW,
                height: l.drawH,
                maxWidth: 'none',
                transform: `rotate(${image.rotation}deg) scale(${sx}, ${sy})`,
                filter: cssFilter(image.filters)
              }}
            />
          )
        }
        return (
          <div
            key={'id' in el ? el.id : i}
            style={{
              position: 'absolute',
              left: el.x * W,
              top: el.y * H,
              width: fw,
              height: fh,
              transform: `rotate(${el.rotation}deg)`,
              transformOrigin: '0 0',
              borderRadius: r,
              overflow: 'hidden',
              background: img ? '#fff' : 'var(--placeholder)',
              boxShadow: el.style.shadow ? `0 ${1.2 * k}px ${3 * k}px rgba(0,0,0,.35)` : undefined
            }}
          >
            {img}
            {bw > 0 && (
              <div style={{ position: 'absolute', inset: 0, border: `${bw}px solid ${el.style.borderColor}`, borderRadius: r }} />
            )}
          </div>
        )
      })}
    </div>
  )
}
