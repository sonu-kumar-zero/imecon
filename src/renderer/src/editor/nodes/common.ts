import type Konva from 'konva'
import { create } from 'zustand'
import type { PageElement, TextElement } from '@shared/types'
import { useDoc, useDocApi } from '@/store/docStore'

/** The raw 2D context behind a Konva context, for the shared drawing functions. */
export const native = (c: Konva.Context): CanvasRenderingContext2D =>
  (c as unknown as { _context: CanvasRenderingContext2D })._context

/** Hit area = the whole box, so transparent parts of shapes and text are still clickable. */
export function boxHit(ctx: Konva.Context, shape: Konva.Shape): void {
  ctx.beginPath()
  ctx.rect(0, 0, shape.width(), shape.height())
  ctx.closePath()
  ctx.fillStrokeShape(shape)
}

/** Bumped when web fonts finish loading, so text re-measures and redraws. */
export const useFontEpoch = create<{ n: number }>()(() => ({ n: 0 }))

interface BoxView {
  el: PageElement
  W: number
  H: number
  locked?: boolean
}

/** Props for an element's Konva group: position, select, move and resize/rotate. */
export function useBoxProps({ el, W, H, locked }: BoxView): Partial<Konva.GroupConfig> & Record<string, unknown> {
  const api = useDocApi()
  const selected = useDoc((s) => s.selectedId === el.id)
  return {
    id: el.id,
    name: `element ${el.type}`,
    x: el.x * W,
    y: el.y * H,
    rotation: el.rotation,
    draggable: !locked,
    onMouseDown: () => !selected && api.getState().select(el.id),
    onTap: () => api.getState().select(el.id),
    onDragEnd: (e: Konva.KonvaEventObject<DragEvent>) => {
      if (e.target !== e.currentTarget) return // a photo was panned inside its frame
      api.getState().updateFrame(el.id, { x: e.target.x() / W, y: e.target.y() / H })
    },
    onTransform: (e: Konva.KonvaEventObject<Event>) => {
      // Turn the transformer's scaling into real size changes, so nothing gets stretched.
      const node = e.target
      const sx = node.scaleX()
      const sy = node.scaleY()
      node.scale({ x: 1, y: 1 })
      const pos = { x: node.x() / W, y: node.y() / H, rotation: node.rotation() }
      if (el.type === 'text') {
        const tr = node.getStage()?.findOne('Transformer') as Konva.Transformer | undefined
        const anchor = tr?.getActiveAnchor() ?? ''
        const side = anchor === 'middle-left' || anchor === 'middle-right'
        api.getState().edit<TextElement>(
          el.id,
          (t) => {
            Object.assign(t, pos)
            t.w = Math.max(0.03, (el.w * W * sx) / W)
            if (!side) t.style.fontSizePt = Math.max(4, Math.min(400, el.style.fontSizePt * sx))
          },
          'transform'
        )
        return
      }
      api.getState().updateFrame(el.id, { ...pos, w: Math.max(4, el.w * W * sx) / W, h: Math.max(4, el.h * H * sy) / H }, 'transform')
    }
  }
}
