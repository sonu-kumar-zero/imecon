import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Layer, Rect, Stage, Transformer } from 'react-konva'
import type Konva from 'konva'
import type { PageElement, StickerSource } from '@shared/types'
import { isLineKind } from '@/model/shapes'
import { useDoc, useDocApi } from '@/store/docStore'
import { addSticker, ASSET_MIME, droppedPaths, importFiles, isAssetDrag, isFileDrag, isStickerDrag, STICKER_MIME } from '@/store/io'
import { useFontEpoch } from './nodes/common'
import { FrameNode } from './nodes/FrameNode'
import { ShapeNode } from './nodes/ShapeNode'
import { StickerNode } from './nodes/StickerNode'
import { TextNode } from './nodes/TextNode'
import { TextEditor } from './TextEditor'

const PAD = 40
const ALL_ANCHORS = ['top-left', 'top-center', 'top-right', 'middle-left', 'middle-right', 'bottom-left', 'bottom-center', 'bottom-right']
const CORNERS = ['top-left', 'top-right', 'bottom-left', 'bottom-right']

/** Which resize handles an element gets, and whether corners keep its shape. */
function handlesFor(el: PageElement | undefined): { anchors: string[]; keepRatio: boolean } {
  if (!el) return { anchors: ALL_ANCHORS, keepRatio: false }
  switch (el.type) {
    case 'text':
      return { anchors: [...CORNERS, 'middle-left', 'middle-right'], keepRatio: true }
    case 'sticker':
      return { anchors: CORNERS, keepRatio: true }
    case 'shape':
      return isLineKind(el.kind) ? { anchors: ['middle-left', 'middle-right'], keepRatio: false } : { anchors: ALL_ANCHORS, keepRatio: false }
    default:
      return { anchors: ALL_ANCHORS, keepRatio: false }
  }
}

function useSize(ref: React.RefObject<HTMLElement | null>): { w: number; h: number } {
  const [size, setSize] = useState({ w: 0, h: 0 })
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }))
    ro.observe(el)
    return () => ro.disconnect()
  }, [ref])
  return size
}

export function PageCanvas(): React.JSX.Element | null {
  const api = useDocApi()
  const book = useDoc((s) => s.book)
  const mode = useDoc((s) => s.mode)
  const pageId = useDoc((s) => s.currentPageId)
  const selectedId = useDoc((s) => s.selectedId)
  const cropId = useDoc((s) => s.cropId)
  const editingTextId = useDoc((s) => s.editingTextId)
  const wrapRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<Konva.Stage>(null)
  const trRef = useRef<Konva.Transformer>(null)
  const [dropFrameId, setDropFrameId] = useState<string | null>(null)
  const [dragging, setDragging] = useState(false)
  const size = useSize(wrapRef)

  const page = book?.pages.find((p) => p.id === pageId)
  const selected = page?.elements.find((e) => e.id === selectedId)
  const editingText = page?.elements.find((e) => e.id === editingTextId && e.type === 'text')
  const wMm = book?.pageSize.widthMm ?? 1
  const hMm = book?.pageSize.heightMm ?? 1
  const pxPerMm = Math.max(0.1, Math.min((size.w - 2 * PAD) / wMm, (size.h - 2 * PAD) / hMm))
  const W = wMm * pxPerMm
  const H = hMm * pxPerMm
  const handles = handlesFor(selected)

  // Attach the resize/rotate handles to the selected element.
  useEffect(() => {
    const tr = trRef.current
    const stage = stageRef.current
    if (!tr || !stage) return
    const node = selectedId && !cropId && !editingTextId ? stage.findOne((n: Konva.Node) => n.id() === selectedId) : undefined
    tr.nodes(node ? [node] : [])
    tr.forceUpdate()
    tr.getLayer()?.batchDraw()
  }, [selectedId, cropId, editingTextId, page, W, H])

  // When web fonts finish loading, re-measure text and redraw.
  useEffect(() => {
    const onFonts = (): void => {
      useFontEpoch.setState((s) => ({ n: s.n + 1 }))
      api.getState().refitText()
      stageRef.current?.batchDraw()
    }
    document.fonts.addEventListener('loadingdone', onFonts)
    return () => document.fonts.removeEventListener('loadingdone', onFonts)
  }, [api])

  /** Pointer position as a page fraction, plus the frame under it (if any). */
  function hitTest(e: React.DragEvent): { x: number; y: number; frameId: string | null } {
    const stage = stageRef.current!
    stage.setPointersPositions(e.nativeEvent)
    const pos = stage.getPointerPosition() ?? { x: W / 2, y: H / 2 }
    const frame = stage.getIntersection(pos)?.findAncestor('.frame')
    return {
      x: Math.min(1, Math.max(0, pos.x / W)),
      y: Math.min(1, Math.max(0, pos.y / H)),
      frameId: frame ? frame.id() : null
    }
  }

  const acceptsPhotos = mode === 'book'

  function onDragOver(e: React.DragEvent): void {
    const photo = acceptsPhotos && (isAssetDrag(e) || isFileDrag(e))
    if (!photo && !isStickerDrag(e)) return
    e.preventDefault()
    e.dataTransfer.dropEffect = 'copy'
    setDragging(true)
    const id = photo ? hitTest(e).frameId : null
    if (id !== dropFrameId) setDropFrameId(id)
  }

  function onDragLeave(e: React.DragEvent): void {
    if (!wrapRef.current?.contains(e.relatedTarget as Node)) {
      setDropFrameId(null)
      setDragging(false)
    }
  }

  async function onDrop(e: React.DragEvent): Promise<void> {
    e.preventDefault()
    setDropFrameId(null)
    setDragging(false)
    const { x, y, frameId } = hitTest(e)
    if (isStickerDrag(e)) {
      const { source, aspect } = JSON.parse(e.dataTransfer.getData(STICKER_MIME)) as { source: StickerSource; aspect: number }
      await addSticker(api, source, aspect, { x, y })
      return
    }
    if (!acceptsPhotos) return
    let assetIds: string[] = []
    if (isAssetDrag(e)) assetIds = [e.dataTransfer.getData(ASSET_MIME)]
    else if (isFileDrag(e)) assetIds = (await importFiles(droppedPaths(e))).map((a) => a.id)
    if (!assetIds.length) return
    const s = api.getState()
    // The first photo fills the frame; any others just go into the library.
    if (frameId) s.placeAsset(frameId, assetIds[0])
    else assetIds.forEach((id, i) => s.addFrameWithAsset(id, x + i * 0.04, y + i * 0.04))
  }

  if (!book || !page) return null

  // While adjusting a photo, draw its frame last so the full-photo preview is on top.
  const ordered = cropId ? [...page.elements.filter((e) => e.id !== cropId), ...page.elements.filter((e) => e.id === cropId)] : page.elements

  return (
    <div
      ref={wrapRef}
      className={`canvas-wrap ${dragging ? 'drag-over' : ''}`}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) api.getState().select(null)
      }}
    >
      {size.w > 0 && (
        <div className="paper" style={{ width: W, height: H }}>
          <Stage
            ref={stageRef}
            width={W}
            height={H}
            onMouseDown={(e) => {
              if (e.target === e.target.getStage() || e.target.name() === 'page-bg') api.getState().select(null)
            }}
          >
            <Layer>
              <Rect name="page-bg" width={W} height={H} fill={page.background} />
              {ordered.map((el) => {
                switch (el.type) {
                  case 'frame':
                    return (
                      <FrameNode key={el.id} el={el} W={W} H={H} pxPerMm={pxPerMm}
                        asset={el.image ? book.assets.find((a) => a.id === el.image!.assetId) : undefined}
                        cropping={el.id === cropId} dropTarget={el.id === dropFrameId} />
                    )
                  case 'text':
                    return <TextNode key={el.id} el={el} W={W} H={H} pxPerMm={pxPerMm} />
                  case 'shape':
                    return <ShapeNode key={el.id} el={el} W={W} H={H} pxPerMm={pxPerMm} />
                  case 'sticker':
                    return <StickerNode key={el.id} el={el} W={W} H={H} assets={book.assets} />
                }
              })}
              <Transformer
                ref={trRef}
                enabledAnchors={handles.anchors}
                keepRatio={handles.keepRatio}
                rotationSnaps={[0, 90, 180, 270]}
                rotationSnapTolerance={4}
                anchorSize={10}
                anchorCornerRadius={5}
                anchorStroke="#7c5cff"
                borderStroke="#7c5cff"
                borderStrokeWidth={2}
                ignoreStroke
                boundBoxFunc={(oldBox, newBox) => (Math.abs(newBox.width) < 12 || Math.abs(newBox.height) < 4 ? oldBox : newBox)}
              />
            </Layer>
          </Stage>
          {editingText?.type === 'text' && <TextEditor key={editingText.id} el={editingText} W={W} H={H} pxPerMm={pxPerMm} />}
        </div>
      )}
      {cropId && (
        <div className="canvas-hint">
          Drag the photo to move it · scroll to zoom · <b>Esc</b> or double-click when done
        </div>
      )}
      {editingTextId && <div className="canvas-hint">Type your text · click outside or press <b>Esc</b> when done</div>}
    </div>
  )
}
