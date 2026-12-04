import { useState } from 'react'
import { Icon, type IconName } from '@/components/Icon'
import { LayoutsTab } from './LayoutsTab'
import { PhotosTab } from './PhotosTab'
import { ShapesTab } from './ShapesTab'
import { StickersTab } from './StickersTab'
import { TextTab } from './TextTab'

export type LibraryTab = 'photos' | 'layouts' | 'text' | 'shapes' | 'stickers'

const TABS: Record<LibraryTab, { label: string; icon: IconName; body: () => React.JSX.Element }> = {
  photos: { label: 'Photos', icon: 'image', body: PhotosTab },
  layouts: { label: 'Layouts', icon: 'layout', body: LayoutsTab },
  text: { label: 'Text', icon: 'text', body: TextTab },
  shapes: { label: 'Shapes', icon: 'shapes', body: ShapesTab },
  stickers: { label: 'Stickers', icon: 'sticker', body: StickersTab }
}

export function LibraryPanel({ tabs }: { tabs: LibraryTab[] }): React.JSX.Element {
  const [tab, setTab] = useState<LibraryTab>(tabs[0])
  const Body = TABS[tab].body
  return (
    <aside className="panel library">
      <div className="tabs">
        {tabs.map((t) => (
          <button key={t} className={tab === t ? 'active' : ''} onClick={() => setTab(t)} title={TABS[t].label}>
            <Icon name={TABS[t].icon} />
            <span>{TABS[t].label}</span>
          </button>
        ))}
      </div>
      <Body />
    </aside>
  )
}
