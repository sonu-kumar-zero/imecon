import type { FrameImage } from '@shared/types'

export interface ImageLayout {
  /** Top-left of the (rotated) displayed image, relative to the frame. */
  gx: number
  gy: number
  /** Size of the displayed image after rotation. */
  dispW: number
  dispH: number
  /** Size to draw the unrotated source at. */
  drawW: number
  drawH: number
  /** Clamped view center. */
  cx: number
  cy: number
}

const clamp = (v: number, lo: number, hi: number): number => (lo > hi ? 0.5 : Math.min(hi, Math.max(lo, v)))

/**
 * Cover-fit an image in a frame of fw × fh, then apply zoom and pan.
 * The view center (cx, cy) is clamped so the frame is always fully covered.
 */
export function imageLayout(fw: number, fh: number, natW: number, natH: number, img: FrameImage): ImageLayout {
  const turned = img.rotation === 90 || img.rotation === 270
  const iw = turned ? natH : natW
  const ih = turned ? natW : natH
  const scale = Math.max(fw / iw, fh / ih) * Math.max(1, img.zoom)
  const dispW = iw * scale
  const dispH = ih * scale
  const cx = clamp(img.cx, fw / 2 / dispW, 1 - fw / 2 / dispW)
  const cy = clamp(img.cy, fh / 2 / dispH, 1 - fh / 2 / dispH)
  return {
    gx: fw / 2 - cx * dispW,
    gy: fh / 2 - cy * dispH,
    dispW,
    dispH,
    drawW: natW * scale,
    drawH: natH * scale,
    cx,
    cy
  }
}

/** View center for a given displayed-image top-left (used while panning). */
export function centerFromOffset(fw: number, fh: number, gx: number, gy: number, l: ImageLayout): { cx: number; cy: number } {
  return { cx: (fw / 2 - gx) / l.dispW, cy: (fh / 2 - gy) / l.dispH }
}

/**
 * Flip in the image's own (unrotated) space so that "flip horizontal"
 * always flips left-right on screen, whatever the rotation.
 */
export function localScale(img: FrameImage): { sx: number; sy: number } {
  const turned = img.rotation === 90 || img.rotation === 270
  const fx = turned ? img.flipY : img.flipX
  const fy = turned ? img.flipX : img.flipY
  return { sx: fx ? -1 : 1, sy: fy ? -1 : 1 }
}
