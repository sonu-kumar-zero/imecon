import { Group, Shape } from 'react-konva'
import type { TextElement } from '@shared/types'
import { drawText, layoutText } from '@/model/draw'
import { useDoc, useDocApi } from '@/store/docStore'
import { boxHit, native, useBoxProps, useFontEpoch } from './common'

interface Props {
  el: TextElement
  W: number
  H: number
  pxPerMm: number
}

export function TextNode({ el, W, H, pxPerMm }: Props): React.JSX.Element {
  const api = useDocApi()
  const editing = useDoc((s) => s.editingTextId === el.id)
  useFontEpoch((s) => s.n) // re-measure when fonts arrive
  const box = useBoxProps({ el, W, H, locked: editing })
  const w = el.w * W
  const L = layoutText(el.text, el.style, w, pxPerMm)
  return (
    <Group {...box} onDblClick={() => api.getState().setEditingText(el.id)} onDblTap={() => api.getState().setEditingText(el.id)}>
      <Shape
        width={w}
        height={L.height}
        opacity={editing ? 0 : 1}
        sceneFunc={(c) => {
          drawText(native(c), el, w, pxPerMm)
        }}
        hitFunc={boxHit} fill="transparent"
      />
    </Group>
  )
}
