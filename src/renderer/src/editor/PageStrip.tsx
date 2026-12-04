import { useState } from 'react'
import { Icon } from '@/components/Icon'
import { PageThumb } from '@/components/PageThumb'
import { useDoc, useDocApi } from '@/store/docStore'
import { addPage } from '@/store/io'

const PAGE_MIME = 'application/x-imecon-page'

export function PageStrip(): React.JSX.Element {
  const api = useDocApi()
  const book = useDoc((s) => s.book)!
  const currentId = useDoc((s) => s.currentPageId)
  const { selectPage, duplicatePage, deletePage, movePage } = api.getState()
  const [dropAt, setDropAt] = useState<number | null>(null)

  return (
    <footer className="page-strip">
      {book.pages.map((p, i) => (
        <div
          key={p.id}
          className={`strip-page ${p.id === currentId ? 'active' : ''} ${dropAt === i ? 'drop-before' : ''} ${dropAt === i + 1 && i === book.pages.length - 1 ? 'drop-after' : ''}`}
          draggable
          onDragStart={(e) => {
            e.dataTransfer.setData(PAGE_MIME, String(i))
            e.dataTransfer.effectAllowed = 'move'
          }}
          onDragOver={(e) => {
            if (!e.dataTransfer.types.includes(PAGE_MIME)) return
            e.preventDefault()
            const r = e.currentTarget.getBoundingClientRect()
            setDropAt(e.clientX < r.left + r.width / 2 ? i : i + 1)
          }}
          onDragLeave={() => setDropAt(null)}
          onDrop={(e) => {
            const from = Number(e.dataTransfer.getData(PAGE_MIME))
            if (dropAt !== null && !Number.isNaN(from)) movePage(from, dropAt > from ? dropAt - 1 : dropAt)
            setDropAt(null)
          }}
          onDragEnd={() => setDropAt(null)}
          onClick={() => selectPage(p.id)}
        >
          <PageThumb page={p} pageSize={book.pageSize} assets={book.assets} maxWidth={120} maxHeight={84} />
          <div className="strip-label">{i === 0 ? 'Cover' : i + 1}</div>
          <div className="strip-actions">
            <button className="icon-btn" title="Duplicate page" onClick={(e) => { e.stopPropagation(); duplicatePage(p.id) }}>
              <Icon name="copy" size={14} />
            </button>
            {book.pages.length > 1 && (
              <button className="icon-btn" title="Delete page" onClick={(e) => { e.stopPropagation(); deletePage(p.id) }}>
                <Icon name="trash" size={14} />
              </button>
            )}
          </div>
        </div>
      ))}
      <button className="strip-add" onClick={() => addPage(api)} title="Add a page after this one">
        <Icon name="plus" size={26} />
        <span>Add page</span>
      </button>
    </footer>
  )
}
