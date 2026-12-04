import { Group, Shape } from 'react-konva'
import type { Asset, StickerElement } from '@shared/types'
import { drawSticker } from '@/model/draw'
import { useImage } from '@/model/images'
import { stickerUrl } from '@/store/library'
import { useLibrary } from '@/store/library'
import { boxHit, native, useBoxProps } from './common'

interface Props {
  el: StickerElement
  W: number
  H: number
  assets: Asset[]
}

export function StickerNode({ el, W, H, assets }: Props): React.JSX.Element {
  useLibrary((s) => s.stickers) // library stickers may load after the page
  const img = useImage(stickerUrl(el.source, assets))
  const box = useBoxProps({ el, W, H })
  const w = el.w * W
  const h = el.h * H
  return (
    <Group {...box}>
      <Shape width={w} height={h} sceneFunc={(c) => drawSticker(native(c), el, w, h, img)} hitFunc={boxHit} fill="transparent" />
    </Group>
  )
}
