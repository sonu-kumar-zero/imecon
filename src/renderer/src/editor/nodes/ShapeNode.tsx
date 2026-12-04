import { Group, Shape } from 'react-konva'
import type { ShapeElement } from '@shared/types'
import { drawShape } from '@/model/draw'
import { boxHit, native, useBoxProps } from './common'

interface Props {
  el: ShapeElement
  W: number
  H: number
  pxPerMm: number
}

export function ShapeNode({ el, W, H, pxPerMm }: Props): React.JSX.Element {
  const box = useBoxProps({ el, W, H })
  const w = el.w * W
  const h = el.h * H
  return (
    <Group {...box}>
      <Shape width={w} height={h} sceneFunc={(c) => drawShape(native(c), el, w, h, pxPerMm)} hitFunc={boxHit} fill="transparent" />
    </Group>
  )
}
