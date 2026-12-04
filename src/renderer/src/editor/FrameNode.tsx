import { useMemo } from 'react'
import { Group, Image as KImage, Rect, Text } from 'react-konva'
import type Konva from 'konva'
import type { Asset, FrameElement } from '@shared/types'
import { assetUrl } from '@/model/factory'
import { centerFromOffset, imageLayout, localScale } from '@/model/geometry'
import { filteredSource, useImage } from '@/model/images'
import { useBook } from '@/store/bookStore'

interface Props {
  el: FrameElement
  W: number
  H: number
  pxPerMm: number
  asset: Asset | undefined
  selected: boolean
  cropping: boolean
  dropTarget: boolean
}

const MAX_ZOOM = 8

function roundRectPath(ctx: Konva.Context, w: number, h: number, r: number): void {
  r = Math.max(0, Math.min(r, w / 2, h / 2))
  ctx.beginPath()
  ctx.moveTo(r, 0)
  ctx.arcTo(w, 0, w, h, r)
  ctx.arcTo(w, h, 0, h, r)
  ctx.arcTo(0, h, 0, 0, r)
  ctx.arcTo(0, 0, w, 0, r)
  ctx.closePath()
}

/**
 * Konva measures a group by its children and ignores clipping, so a zoomed photo
 * would make the selection box far bigger than the frame. Report the frame's size instead.
 */
function clipBounds(g: Konva.Group, w: number, h: number): void {
  const node = g as unknown as {
    getClientRect: Konva.Group['getClientRect']
    _transformedRect(r: object, top?: Konva.Node): ReturnType<Konva.Group['getClientRect']>
  }
  node.getClientRect = (config = {}) => {
    const rect = { x: 0, y: 0, width: w, height: h }
    return config.skipTransform ? rect : node._transformedRect(rect, config.relativeTo)
  }
}

export function FrameNode({ el, W, H, pxPerMm, asset, selected, cropping, dropTarget }: Props): React.JSX.Element {
  const { select, setCrop, updateFrame, updateImage } = useBook.getState()
  const fw = el.w * W
  const fh = el.h * H
  const r = el.style.radiusMm * pxPerMm
  const bw = el.style.borderWidthMm * pxPerMm

  const img = useImage(asset ? assetUrl(asset) : null)
  const f = el.image?.filters
  const source = useMemo(
    () => (img && f ? filteredSource(img, f) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [img, f?.grayscale, f?.sepia, f?.brightness, f?.contrast]
  )
  const layout = el.image && asset ? imageLayout(fw, fh, asset.width, asset.height, el.image) : null

  const photo = (ghost: boolean): React.JSX.Element | null => {
    if (!layout || !source || !el.image) return null
    const { sx, sy } = localScale(el.image)
    return (
      <KImage
        image={source}
        x={layout.gx + layout.dispW / 2}
        y={layout.gy + layout.dispH / 2}
        width={layout.drawW}
        height={layout.drawH}
        offsetX={layout.drawW / 2}
        offsetY={layout.drawH / 2}
        rotation={el.image.rotation}
        scaleX={sx}
        scaleY={sy}
        opacity={ghost ? 0.35 : 1}
        listening={!ghost}
        draggable={!ghost && cropping}
        onDragMove={ghost ? undefined : onPan}
      />
    )
  }

  function onPan(e: Konva.KonvaEventObject<DragEvent>): void {
    if (!layout || !el.image || !asset) return
    const node = e.target
    const c = centerFromOffset(fw, fh, node.x() - layout.dispW / 2, node.y() - layout.dispH / 2, layout)
    const next = imageLayout(fw, fh, asset.width, asset.height, { ...el.image, ...c })
    node.position({ x: next.gx + next.dispW / 2, y: next.gy + next.dispH / 2 })
    updateImage(el.id, { cx: next.cx, cy: next.cy }, 'pan')
  }

  function onWheel(e: Konva.KonvaEventObject<WheelEvent>): void {
    if (!cropping || !el.image) return
    e.evt.preventDefault()
    const factor = e.evt.deltaY < 0 ? 1.08 : 1 / 1.08
    updateImage(el.id, { zoom: Math.min(MAX_ZOOM, Math.max(1, el.image.zoom * factor)) }, 'zoom')
  }

  function onTransform(e: Konva.KonvaEventObject<Event>): void {
    // Turn the transformer's scaling into a real size change, so photos re-fit instead of stretching.
    const node = e.target
    const w = Math.max(10, fw * node.scaleX())
    const h = Math.max(10, fh * node.scaleY())
    node.scale({ x: 1, y: 1 })
    updateFrame(el.id, { x: node.x() / W, y: node.y() / H, w: w / W, h: h / H, rotation: node.rotation() }, 'transform')
  }

  const fontSize = Math.max(10, Math.min(18, Math.min(fw, fh) * 0.09))

  return (
    <Group
      id={el.id}
      name="frame"
      x={el.x * W}
      y={el.y * H}
      rotation={el.rotation}
      draggable={!cropping}
      onMouseDown={() => !selected && select(el.id)}
      onTap={() => select(el.id)}
      onDblClick={() => el.image && setCrop(cropping ? null : el.id)}
      onDblTap={() => el.image && setCrop(cropping ? null : el.id)}
      onDragEnd={(e) => {
        if (e.target !== e.currentTarget) return // the photo was panned, not the frame moved
        updateFrame(el.id, { x: e.target.x() / W, y: e.target.y() / H })
      }}
      onTransform={onTransform}
      onWheel={onWheel}
    >
      {el.style.shadow && (
        <Rect width={fw} height={fh} cornerRadius={Math.min(r, fw / 2, fh / 2)} fill="#ffffff"
          shadowColor="black" shadowBlur={3 * pxPerMm} shadowOpacity={0.35} shadowOffsetY={1.2 * pxPerMm} listening={false} />
      )}
      {cropping && photo(true)}
      <Group clipFunc={(ctx) => roundRectPath(ctx, fw, fh, r)} ref={(g) => { if (g) clipBounds(g, fw, fh) }}>
        {layout && source ? (
          <>
            <Rect width={fw} height={fh} fill="#ffffff" />
            {photo(false)}
          </>
        ) : (
          <>
            <Rect width={fw} height={fh} fill="#f3eefb" stroke="#c9b8f0" strokeWidth={2} dash={[8, 6]} />
            <Text width={fw} height={fh} align="center" verticalAlign="middle" text={el.image ? 'Loading…' : '+\nDrop a photo'}
              fontSize={fontSize} fontStyle="bold" fill="#9b87d6" lineHeight={1.3} listening={false} />
          </>
        )}
      </Group>
      {bw > 0 && (
        <Rect x={bw / 2} y={bw / 2} width={Math.max(0, fw - bw)} height={Math.max(0, fh - bw)}
          cornerRadius={Math.max(0, Math.min(r - bw / 2, fw / 2, fh / 2))} stroke={el.style.borderColor} strokeWidth={bw} listening={false} />
      )}
      {(dropTarget || cropping) && (
        <Rect width={fw} height={fh} stroke={dropTarget ? '#ff6b57' : '#7c5cff'} strokeWidth={3} dash={cropping ? [10, 6] : undefined} listening={false} />
      )}
    </Group>
  )
}
