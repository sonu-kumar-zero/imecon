// Small previews of shapes and stickers for the side panels.
import { useEffect, useRef } from 'react'
import type { ShapeElement, ShapeKind, StickerSource } from '@shared/types'
import { drawShape } from '@/model/draw'
import { defaultShapeStyle } from '@/model/factory'
import { EMOJI_FONTS } from '@/model/fonts'
import { isLineKind } from '@/model/shapes'
import { builtinStickerUrl } from '@/model/stickers'
import { stickerUrl } from '@/store/library'

export function ShapeIcon({ kind, size = 44 }: { kind: ShapeKind; size?: number }): React.JSX.Element {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = ref.current
    if (!c) return
    const ratio = window.devicePixelRatio || 1
    c.width = c.height = size * ratio
    const ctx = c.getContext('2d')!
    ctx.scale(ratio, ratio)
    const line = isLineKind(kind)
    const w = size * 0.84
    const h = line ? size * 0.3 : kind === 'bubble' || kind === 'cloud' ? size * 0.66 : size * 0.84
    const el: ShapeElement = {
      id: '', type: 'shape', kind, x: 0, y: 0, w: 0, h: 0, rotation: 0,
      style: { ...defaultShapeStyle(kind), fill: line ? null : '#ffc94a', stroke: line ? '#2b2d42' : '#f0a92b', strokeWidthMm: line ? 2.5 : 1.5 }
    }
    ctx.translate((size - w) / 2, (size - h) / 2)
    drawShape(ctx, el, w, h, 1)
  }, [kind, size])
  return <canvas ref={ref} style={{ width: size, height: size }} />
}

export function StickerIcon({ source, size = 52 }: { source: StickerSource; size?: number }): React.JSX.Element {
  if (source.kind === 'emoji') {
    return <span className="emoji" style={{ fontSize: size * 0.72, fontFamily: EMOJI_FONTS, lineHeight: `${size}px` }}>{source.char}</span>
  }
  const url = source.kind === 'builtin' ? builtinStickerUrl(source.id) : stickerUrl(source, [])
  return url ? <img src={url} alt="" draggable={false} style={{ width: size, height: size, objectFit: 'contain' }} /> : <span />
}
