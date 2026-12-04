import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Layer, Rect, Stage, Transformer } from 'react-konva'
import type Konva from 'konva'
import { useBook } from '@/store/bookStore'
import { ASSET_MIME, droppedPaths, importFiles, isAssetDrag, isFileDrag } from '@/store/io'
import { FrameNode } from './FrameNode'

const PAD = 40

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
  const book = useBook((s) => s.book)
  const pageId = useBook((s) => s.currentPageId)
  const selectedId = useBook((s) => s.selectedId)
  const cropId = useBook((s) => s.cropId)
  const wrapRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<Konva.Stage>(null)
  const trRef = useRef<Konva.Transformer>(null)
  const [dropFrameId, setDropFrameId] = useState<string | null>(null)
  const [dragging, setDragging] = useState(false)
  const size = useSize(wrapRef)

  const page = book?.pages.find((p) => p.id === pageId)
  const wMm = book?.pageSize.widthMm ?? 1
  const hMm = book?.pageSize.heightMm ?? 1
  const pxPerMm = Math.max(0.1, Math.min((size.w - 2 * PAD) / wMm, (size.h - 2 * PAD) / hMm))
  const W = wMm * pxPerMm
  const H = hMm * pxPerMm

  // Attach the resize/rotate handles to the selected frame.
  useEffect(() => {
    const tr = trRef.current
    const stage = stageRef.current
    if (!tr || !stage) return
    const node = selectedId && !cropId ? stage.findOne((n: Konva.Node) => n.id() === selectedId) : undefined
    tr.nodes(node ? [node] : [])
    tr.getLayer()?.batchDraw()
  }, [selectedId, cropId, page, W, H])

  /** Pointer position as a page fraction, plus the frame under it (if any). */
  function hitTest(e: React.DragEvent): { x: number; y: number; frameId: string | null } {
    const stage = stageRef.current!
    stage.setPointersPositions(e.nativeEvent)
    const pos = stage.getPointerPosition() ?? { x: W / 2, y: H / 2 }
    const shape = stage.getIntersection(pos)
    const frame = shape?.findAncestor('.frame')
    return {
      x: Math.min(1, Math.max(0, pos.x / W)),
      y: Math.min(1, Math.max(0, pos.y / H)),
      frameId: frame ? frame.id() : null
    }
  }

  function onDragOver(e: React.DragEvent): void {
    if (!isAssetDrag(e) && !isFileDrag(e)) return
    e.preventDefault()
    e.dataTransfer.dropEffect = 'copy'
    setDragging(true)
    const id = hitTest(e).frameId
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
    const store = useBook.getState()
    let assetIds: string[] = []
    if (isAssetDrag(e)) {
      assetIds = [e.dataTransfer.getData(ASSET_MIME)]
    } else if (isFileDrag(e)) {
      assetIds = (await importFiles(droppedPaths(e))).map((a) => a.id)
    }
    if (!assetIds.length) return
    if (frameId) {
      // The first photo fills the frame; any others just go into the library.
      store.placeAsset(frameId, assetIds[0])
    } else {
      assetIds.forEach((id, i) => store.addFrameWithAsset(id, x + i * 0.04, y + i * 0.04))
    }
  }

  if (!book || !page) return null

  return (
    <div
      ref={wrapRef}
      className={`canvas-wrap ${dragging ? 'drag-over' : ''}`}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) useBook.getState().select(null)
      }}
    >
      {size.w > 0 && (
        <div className="paper" style={{ width: W, height: H }}>
          <Stage
            ref={stageRef}
            width={W}
            height={H}
            onMouseDown={(e) => {
              if (e.target === e.target.getStage() || e.target.name() === 'page-bg') useBook.getState().select(null)
            }}
          >
            <Layer>
              <Rect name="page-bg" width={W} height={H} fill={page.background} />
              {/* While adjusting a photo, draw its frame last so the full-photo preview is on top. */}
              {[...page.elements.filter((e) => e.id !== cropId), ...page.elements.filter((e) => e.id === cropId)].map((el) => (
                <FrameNode
                  key={el.id}
                  el={el}
                  W={W}
                  H={H}
                  pxPerMm={pxPerMm}
                  asset={el.image ? book.assets.find((a) => a.id === el.image!.assetId) : undefined}
                  selected={el.id === selectedId}
                  cropping={el.id === cropId}
                  dropTarget={el.id === dropFrameId}
                />
              ))}
              <Transformer
                ref={trRef}
                rotationSnaps={[0, 90, 180, 270]}
                rotationSnapTolerance={4}
                anchorSize={10}
                anchorCornerRadius={5}
                anchorStroke="#7c5cff"
                borderStroke="#7c5cff"
                borderStrokeWidth={2}
                ignoreStroke
                boundBoxFunc={(oldBox, newBox) => (Math.abs(newBox.width) < 20 || Math.abs(newBox.height) < 20 ? oldBox : newBox)}
              />
            </Layer>
          </Stage>
        </div>
      )}
      {cropId && (
        <div className="canvas-hint">
          Drag the photo to move it · scroll to zoom · <b>Esc</b> or double-click when done
        </div>
      )}
    </div>
  )
}
