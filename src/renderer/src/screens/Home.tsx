import { useEffect, useState } from 'react'
import type { RecentBook } from '@shared/types'
import { Icon } from '@/components/Icon'
import { PackCard } from '@/components/PackCard'
import { useApp } from '@/store/app'
import { openBook, openTemplatesScreen } from '@/store/io'
import { showPack, usePacks } from '@/store/packs'
import { NewBookDialog } from './NewBookDialog'

function fileName(path: string): string {
  return path.split(/[\\/]/).pop() ?? path
}

export function Home(): React.JSX.Element {
  const [recent, setRecent] = useState<RecentBook[] | null>(null)
  const [creating, setCreating] = useState(false)
  const packs = usePacks((s) => s.packs)

  const refresh = (): void => {
    window.imecon.recentList().then(setRecent)
  }
  useEffect(refresh, [])
  useEffect(() => {
    usePacks.getState().refresh()
  }, [])

  const remove = async (path: string): Promise<void> => {
    await window.imecon.recentRemove(path)
    refresh()
  }

  return (
    <div className="home">
      <header className="home-header">
        <div className="logo">
          <span className="logo-mark">
            <Icon name="book" size={26} />
          </span>
          imecon
        </div>
        <p className="tagline">Drag in your photos and make a picture book.</p>
      </header>

      <main className="home-main">
        {packs.length > 0 && (
          <section className="pack-row-section">
            <div className="home-title-row">
              <h1>Start from a ready-made book</h1>
              <button className="btn" onClick={() => useApp.getState().go('gallery')}>
                See all ({packs.length}) <Icon name="chevronRight" />
              </button>
            </div>
            <div className="pack-row">
              {packs.slice(0, 10).map((p) => <PackCard key={p.id} pack={p} onOpen={() => showPack(p.id)} />)}
            </div>
          </section>
        )}

        <div className="home-title-row">
          <h1>My Books</h1>
          <div className="button-row">
            <button className="btn" onClick={() => openTemplatesScreen('home')}>
              <Icon name="templates" /> Templates
            </button>
            <button className="btn" onClick={() => openBook()}>
              <Icon name="open" /> Open a book…
            </button>
          </div>
        </div>

        <div className="book-grid">
          <button className="book-card new-book" onClick={() => setCreating(true)}>
            <span className="new-book-plus">
              <Icon name="plus" size={36} />
            </span>
            <span className="book-card-title">New book</span>
          </button>

          {recent?.map((b) => (
            <div key={b.path} className="book-card" role="button" tabIndex={0} title={b.path}
              onClick={() => openBook(b.path)}
              onKeyDown={(e) => e.key === 'Enter' && openBook(b.path)}>
              <div className="book-cover">
                {b.cover ? <img src={b.cover} alt="" /> : <Icon name="image" size={40} />}
              </div>
              <div className="book-card-title">{b.title || fileName(b.path)}</div>
              <div className="book-card-meta">
                {b.pageCount} {b.pageCount === 1 ? 'page' : 'pages'} · {new Date(b.openedAt).toLocaleDateString()}
              </div>
              <button className="icon-btn book-remove" title="Remove from My Books (the file is kept)"
                onClick={(e) => {
                  e.stopPropagation()
                  remove(b.path)
                }}>
                <Icon name="x" size={14} />
              </button>
            </div>
          ))}
        </div>

        {recent && recent.length === 0 && (
          <p className="home-empty">Your books will show up here. Start with <b>New book</b>.</p>
        )}
      </main>

      {creating && <NewBookDialog onClose={() => setCreating(false)} />}
    </div>
  )
}
