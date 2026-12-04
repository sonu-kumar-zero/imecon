// Minimal types for the parts of page-flip (StPageFlip) that imecon uses.
declare module 'page-flip' {
  export interface FlipSettings {
    width: number
    height: number
    size?: 'fixed' | 'stretch'
    showCover?: boolean
    usePortrait?: boolean
    drawShadow?: boolean
    maxShadowOpacity?: number
    flippingTime?: number
    mobileScrollSupport?: boolean
    showPageCorners?: boolean
    startPage?: number
    autoSize?: boolean
    swipeDistance?: number
  }
  export type FlipState = 'user_fold' | 'fold_corner' | 'flipping' | 'read'
  export class PageFlip {
    constructor(element: HTMLElement, settings: FlipSettings)
    loadFromImages(urls: string[]): void
    flipNext(): void
    flipPrev(): void
    flip(page: number): void
    turnToPage(page: number): void
    getCurrentPageIndex(): number
    getPageCount(): number
    on(event: 'flip', cb: (e: { data: number }) => void): PageFlip
    on(event: 'changeState', cb: (e: { data: FlipState }) => void): PageFlip
    on(event: 'init', cb: (e: { data: { page: number } }) => void): PageFlip
    /** The renderer, created by loadFromImages. */
    getRender(): object
    destroy(): void
  }
}
