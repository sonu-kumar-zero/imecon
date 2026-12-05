// All ready-made books, by category.
import { useEffect, useState } from 'react'
import { Icon } from '@/components/Icon'
import { PackCard } from '@/components/PackCard'
import { useApp } from '@/store/app'
import { droppedPaths } from '@/store/io'
import { importPacks, showPack, usePacks } from '@/store/packs'
import { PACK_CATEGORIES, PACK_EXTENSION } from '@shared/types'

export function Gallery(): React.JSX.Element {
  const packs = usePacks((s) => s.packs)
  const loaded = usePacks((s) => s.loaded)
  const [category, setCategory] = useState<string | null>(null)
  useEffect(() => {
    usePacks.getState().refresh()
  }, [])

  // Known categories in their usual order, then any others the packs use.
  const used = new Set(packs.map((p) => p.category))
  const categories = [...PACK_CATEGORIES.filter((c) => used.has(c)), ...[...used].filter((c) => !(PACK_CATEGORIES as readonly string[]).includes(c))]
  const shown = category ? packs.filter((p) => p.category === category) : packs
  const mine = shown.filter((p) => p.source === 'imported')
  const bundled = shown.filter((p) => p.source === 'bundled')

  const importAndShow = async (paths?: string[]): Promise<void> => {
    const added = await importPacks(paths)
    if (added.length === 1) showPack(added[0].id)
  }

  return (
    <div className="home" onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault()
        const paths = droppedPaths(e).filter((p) => p.toLowerCase().endsWith(`.${PACK_EXTENSION}`))
        if (paths.length) importAndShow(paths)
      }}>
      <header className="home-header">
        <button className="btn ghost" onClick={() => useApp.getState().go('home')}>
          <Icon name="chevronLeft" /> My Books
        </button>
        <h1 className="gallery-title">Ready-made books</h1>
        <p className="tagline">Pick a design, drag in your photos, and your book is ready.</p>
      </header>

      <main className="home-main">
        <div className="home-title-row">
          <div className="chips">
            <button className={`chip ${category === null ? 'on' : ''}`} onClick={() => setCategory(null)}>All</button>
            {categories.map((c) => (
              <button key={c} className={`chip ${category === c ? 'on' : ''}`} onClick={() => setCategory(c)}>{c}</button>
            ))}
          </div>
          <button className="btn" onClick={() => importAndShow()} title={`Add a .${PACK_EXTENSION} file you were given or bought`}>
            <Icon name="open" /> Import…
          </button>
        </div>

        {bundled.length > 0 && (
          <div className="book-grid pack-grid">
            {bundled.map((p) => <PackCard key={p.id} pack={p} onOpen={() => showPack(p.id)} />)}
          </div>
        )}
        {mine.length > 0 && (
          <>
            <h2 className="gallery-section">Added by you</h2>
            <div className="book-grid pack-grid">
              {mine.map((p) => <PackCard key={p.id} pack={p} onOpen={() => showPack(p.id)} />)}
            </div>
          </>
        )}
        {loaded && shown.length === 0 && <p className="home-empty">No ready-made books here yet.</p>}
      </main>
    </div>
  )
}
