// Outlines for the shape elements, built in a w × h box.
import type { ShapeKind } from '@shared/types'

export const SHAPE_KINDS: { kind: ShapeKind; label: string; group: 'basic' | 'fun' | 'lines' }[] = [
  { kind: 'rect', label: 'Rectangle', group: 'basic' },
  { kind: 'roundRect', label: 'Rounded rectangle', group: 'basic' },
  { kind: 'ellipse', label: 'Circle', group: 'basic' },
  { kind: 'triangle', label: 'Triangle', group: 'basic' },
  { kind: 'star', label: 'Star', group: 'fun' },
  { kind: 'heart', label: 'Heart', group: 'fun' },
  { kind: 'bubble', label: 'Speech bubble', group: 'fun' },
  { kind: 'cloud', label: 'Cloud', group: 'fun' },
  { kind: 'line', label: 'Line', group: 'lines' },
  { kind: 'arrow', label: 'Arrow', group: 'lines' },
  { kind: 'doubleArrow', label: 'Double arrow', group: 'lines' }
]

export const isLineKind = (k: ShapeKind): boolean => k === 'line' || k === 'arrow' || k === 'doubleArrow'

/** Closed outline for filled shapes (not lines). */
export function shapePath(kind: ShapeKind, w: number, h: number): Path2D {
  const p = new Path2D()
  const X = (u: number): number => u * w
  const Y = (v: number): number => v * h
  switch (kind) {
    case 'rect':
      p.rect(0, 0, w, h)
      break
    case 'roundRect':
      p.roundRect(0, 0, w, h, Math.min(w, h) * 0.18)
      break
    case 'ellipse':
      p.ellipse(w / 2, h / 2, w / 2, h / 2, 0, 0, Math.PI * 2)
      break
    case 'triangle':
      p.moveTo(X(0.5), 0)
      p.lineTo(w, h)
      p.lineTo(0, h)
      p.closePath()
      break
    case 'star': {
      // 5-point star stretched to fill the box exactly.
      const pts: [number, number][] = []
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 5
        const r = i % 2 === 0 ? 1 : 0.45
        pts.push([Math.cos(a) * r, Math.sin(a) * r])
      }
      const minY = -1
      const maxY = Math.sin(-Math.PI / 2 + (4 * Math.PI) / 5) // lowest outer point
      const maxX = Math.cos(-Math.PI / 2 + (2 * Math.PI) / 5)
      pts.forEach(([x, y], i) => {
        const px = w / 2 + (x / maxX) * (w / 2)
        const py = ((y - minY) / (maxY - minY)) * h
        if (i === 0) p.moveTo(px, py)
        else p.lineTo(px, py)
      })
      p.closePath()
      break
    }
    case 'heart':
      p.moveTo(X(0.5), Y(0.97))
      p.bezierCurveTo(X(0.2), Y(0.72), 0, Y(0.52), 0, Y(0.3))
      p.bezierCurveTo(0, Y(0.1), X(0.14), 0, X(0.28), 0)
      p.bezierCurveTo(X(0.4), 0, X(0.47), Y(0.08), X(0.5), Y(0.2))
      p.bezierCurveTo(X(0.53), Y(0.08), X(0.6), 0, X(0.72), 0)
      p.bezierCurveTo(X(0.86), 0, w, Y(0.1), w, Y(0.3))
      p.bezierCurveTo(w, Y(0.52), X(0.8), Y(0.72), X(0.5), Y(0.97))
      p.closePath()
      break
    case 'bubble': {
      const bh = h * 0.78
      const r = Math.min(w, bh) * 0.22
      p.moveTo(r, 0)
      p.lineTo(w - r, 0)
      p.arcTo(w, 0, w, r, r)
      p.lineTo(w, bh - r)
      p.arcTo(w, bh, w - r, bh, r)
      p.lineTo(X(0.4), bh)
      p.lineTo(X(0.14), h)
      p.lineTo(X(0.24), bh)
      p.lineTo(r, bh)
      p.arcTo(0, bh, 0, bh - r, r)
      p.lineTo(0, r)
      p.arcTo(0, 0, r, 0, r)
      p.closePath()
      break
    }
    case 'cloud':
      p.moveTo(X(0.24), Y(0.9))
      p.bezierCurveTo(X(0.07), Y(0.9), 0, Y(0.74), X(0.08), Y(0.6))
      p.bezierCurveTo(X(0.0), Y(0.44), X(0.1), Y(0.3), X(0.24), Y(0.34))
      p.bezierCurveTo(X(0.24), Y(0.12), X(0.44), 0, X(0.56), Y(0.14))
      p.bezierCurveTo(X(0.66), 0, X(0.88), Y(0.06), X(0.86), Y(0.3))
      p.bezierCurveTo(X(0.99), Y(0.32), w, Y(0.52), X(0.93), Y(0.6))
      p.bezierCurveTo(w, Y(0.76), X(0.92), Y(0.9), X(0.78), Y(0.9))
      p.closePath()
      break
    default:
      p.rect(0, 0, w, h)
  }
  return p
}
