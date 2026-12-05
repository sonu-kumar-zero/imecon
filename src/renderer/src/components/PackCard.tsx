import type { PackInfo } from '@shared/types'
import { Icon } from './Icon'

export function PackCard({ pack, onOpen }: { pack: PackInfo; onOpen(): void }): React.JSX.Element {
  const { widthMm, heightMm } = pack.pageSize
  return (
    <button className="book-card pack-card" onClick={onOpen} title={pack.description || pack.name}>
      <div className="pack-cover">
        {pack.cover ? (
          <img src={pack.cover} alt="" style={{ aspectRatio: `${widthMm} / ${heightMm}` }} draggable={false} />
        ) : (
          <Icon name="book" size={40} />
        )}
        <span className="price-badge">{pack.priceLabel || 'Free'}</span>
      </div>
      <div className="book-card-title">{pack.name}</div>
      <div className="book-card-meta">
        {pack.category} · {pack.pageCount} {pack.pageCount === 1 ? 'page' : 'pages'}
      </div>
    </button>
  )
}
