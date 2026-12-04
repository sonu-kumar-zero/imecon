// Typing into a text box: a textarea laid exactly over the text on the canvas.
import { useEffect, useRef } from 'react'
import type { TextElement } from '@shared/types'
import { layoutText } from '@/model/draw'
import { fontPx, fontString } from '@/model/fonts'
import { useDocApi } from '@/store/docStore'

interface Props {
  el: TextElement
  W: number
  H: number
  pxPerMm: number
}

export function TextEditor({ el, W, H, pxPerMm }: Props): React.JSX.Element {
  const api = useDocApi()
  const ref = useRef<HTMLTextAreaElement>(null)
  const L = layoutText(el.text, el.style, el.w * W, pxPerMm)

  useEffect(() => {
    ref.current?.focus()
    ref.current?.select()
  }, [])

  const finish = (): void => {
    const s = api.getState()
    if (s.editingTextId !== el.id) return
    const current = s.book?.pages.flatMap((p) => p.elements).find((e) => e.id === el.id)
    s.setEditingText(null)
    // An empty text box is removed, like in most design tools.
    if (current?.type === 'text' && !current.text.trim()) s.deleteElement(el.id)
  }

  return (
    <textarea
      ref={ref}
      className="text-editor"
      value={el.text}
      spellCheck
      onChange={(e) => api.getState().edit<TextElement>(el.id, (t) => void (t.text = e.target.value), 'typing')}
      onBlur={finish}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.preventDefault()
          finish()
        }
      }}
      style={{
        left: el.x * W,
        top: el.y * H,
        width: el.w * W,
        height: Math.max(L.height, L.lineH + 2 * L.pad),
        transform: `rotate(${el.rotation}deg)`,
        font: fontString(el.style, fontPx(el.style, pxPerMm)),
        lineHeight: `${L.lineH}px`,
        padding: L.pad,
        textAlign: el.style.align,
        color: el.style.color,
        background: el.style.highlight ?? 'rgba(255, 255, 255, 0.55)',
        borderRadius: L.fontPx * 0.25
      }}
    />
  )
}
