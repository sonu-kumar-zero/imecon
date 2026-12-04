import { useState } from 'react'
import type { StickerSource } from '@shared/types'
import { Icon } from '@/components/Icon'
import { StickerIcon } from '@/components/Previews'
import { EMOJI_GROUPS, emojiList } from '@/model/emoji'
import { BUILTIN_STICKERS } from '@/model/stickers'
import { useDocApi } from '@/store/docStore'
import { addSticker, deleteLibrarySticker, importStickers, STICKER_MIME } from '@/store/io'
import { useLibrary } from '@/store/library'

/** First emoji (grapheme) in a string, or '' if there is none. */
function firstEmoji(text: string): string {
  const seg = new Intl.Segmenter(undefined, { granularity: 'grapheme' })
  for (const { segment } of seg.segment(text.trim())) {
    if (/\p{Extended_Pictographic}|\p{Regional_Indicator}/u.test(segment)) return segment
  }
  return ''
}

export function StickersTab(): React.JSX.Element {
  const api = useDocApi()
  const mine = useLibrary((s) => s.stickers)
  const [busy, setBusy] = useState(false)
  const [typed, setTyped] = useState('')

  const item = (key: string, source: StickerSource, title: string, aspect = 1, onRemove?: () => void): React.JSX.Element => (
    <div
      key={key}
      className="sticker-btn"
      title={title}
      role="button"
      tabIndex={0}
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData(STICKER_MIME, JSON.stringify({ source, aspect }))
        e.dataTransfer.effectAllowed = 'copy'
      }}
      onClick={() => addSticker(api, source, aspect)}
      onKeyDown={(e) => e.key === 'Enter' && addSticker(api, source, aspect)}
    >
      <StickerIcon source={source} size={source.kind === 'emoji' ? 38 : 52} />
      {onRemove && (
        <button className="icon-btn asset-remove" title="Delete from my stickers"
          onClick={(e) => {
            e.stopPropagation()
            onRemove()
          }}>
          <Icon name="x" size={12} />
        </button>
      )}
    </div>
  )

  const emoji = firstEmoji(typed)

  return (
    <div className="library-body">
      <p className="muted small-print">Click a sticker to add it, or drag it onto the page.</p>

      <h4 className="panel-heading">My stickers</h4>
      <button className="btn small block" disabled={busy}
        onClick={async () => {
          setBusy(true)
          try {
            await importStickers()
          } finally {
            setBusy(false)
          }
        }}>
        <Icon name="plus" /> Add my own (PNG)
      </button>
      {mine.length > 0 ? (
        <div className="sticker-grid">
          {mine.map((s) =>
            item(s.id, { kind: 'library', stickerId: s.id }, s.name, s.width / s.height, () => {
              if (confirm(`Delete “${s.name}” from your stickers? Books that already use it keep their copy.`)) deleteLibrarySticker(s.id)
            })
          )}
        </div>
      ) : (
        <p className="muted small-print">Use a PNG with a transparent background. Your stickers are kept for every book.</p>
      )}

      <h4 className="panel-heading">Stickers</h4>
      <div className="sticker-grid">{BUILTIN_STICKERS.map((s) => item(s.id, { kind: 'builtin', id: s.id }, s.name))}</div>

      <h4 className="panel-heading">Emoji</h4>
      <form
        className="emoji-input"
        onSubmit={(e) => {
          e.preventDefault()
          if (emoji) addSticker(api, { kind: 'emoji', char: emoji })
          setTyped('')
        }}
      >
        <input value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="Type or paste any emoji" />
        <button className="btn small" disabled={!emoji}>Add</button>
      </form>
      {EMOJI_GROUPS.map((g) => (
        <div key={g.name}>
          <p className="emoji-group">{g.name}</p>
          <div className="sticker-grid emoji-grid">{emojiList(g.chars).map((c) => item(`${g.name}-${c}`, { kind: 'emoji', char: c }, c))}</div>
        </div>
      ))}
    </div>
  )
}
