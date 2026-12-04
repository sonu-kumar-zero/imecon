// Small stroke icons (24×24 grid).
const PATHS = {
  home: 'M3 11l9-7 9 7M5 10v10h14V10',
  plus: 'M12 5v14M5 12h14',
  open: 'M3 7h6l2 2h10v10H3zM3 7v12',
  save: 'M5 3h11l3 3v15H5zM8 3v6h8V3M8 21v-7h8v7',
  undo: 'M9 14L4 9l5-5M4 9h10a6 6 0 010 12h-3',
  redo: 'M15 14l5-5-5-5M20 9H10a6 6 0 000 12h3',
  image: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15 9.5a1.5 1.5 0 103 0 1.5 1.5 0 00-3 0',
  folder: 'M3 6h6l2 2h10v11H3z',
  layout: 'M4 4h16v16H4zM4 12h16M12 4v16',
  trash: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3',
  copy: 'M8 8h12v12H8zM16 8V4H4v12h4',
  x: 'M6 6l12 12M18 6L6 18',
  rotateL: 'M4 4v6h6M4.5 10A8 8 0 1112 20',
  rotateR: 'M20 4v6h-6M19.5 10A8 8 0 1012 20',
  flipH: 'M12 3v18M8 7L3 12l5 5zM16 7l5 5-5 5z',
  flipV: 'M3 12h18M7 8l5-5 5 5zM7 16l5 5 5-5z',
  crop: 'M6 2v16h16M2 6h16v16',
  front: 'M8 8h12v12H8zM4 4h12v4M4 4v12h4',
  back: 'M4 4h12v12H4zM8 16v4h12V8h-4',
  check: 'M5 12l5 5 9-10',
  book: 'M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2zM4 21V5',
  text: 'M5 6V4h14v2M12 4v16M9 20h6',
  shapes: 'M3 21l5-9 5 9zM14 4h7v7h-7zM8.5 3.5a3.5 3.5 0 110 7 3.5 3.5 0 010-7',
  sticker: 'M4 4h16v9l-7 7H4zM13 20v-7h7M8.5 9.5h.01M14.5 9.5h.01M8.5 13.5q2 2 4 0',
  bold: 'M7 4h6a4 4 0 010 8H7zM7 12h7a4 4 0 010 8H7z',
  italic: 'M14 4h-4M14 20h-4M15 4L9 20',
  alignLeft: 'M4 6h16M4 10h10M4 14h16M4 18h10',
  alignCenter: 'M4 6h16M7 10h10M4 14h16M7 18h10',
  alignRight: 'M4 6h16M10 10h10M4 14h16M10 18h10',
  chevronLeft: 'M15 18l-6-6 6-6',
  chevronRight: 'M9 18l6-6-6-6',
  play: 'M7 4l13 8-13 8z',
  pause: 'M7 4h3v16H7zM14 4h3v16h-3z',
  sound: 'M4 9h4l5-4v14l-5-4H4zM16 8.5a5 5 0 010 7M18.5 6a8.5 8.5 0 010 12',
  mute: 'M4 9h4l5-4v14l-5-4H4zM16 9l5 6M21 9l-5 6',
  expand: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',
  shrink: 'M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5',
  eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 100 6 3 3 0 000-6',
  export: 'M12 3v12M7 8l5-5 5 5M4 15v5h16v-5',
  templates: 'M4 4h7v7H4zM13 4h7v4h-7zM13 10h7v10h-7zM4 13h7v7H4z',
  duplicate: 'M9 9h11v11H9zM5 15H4V4h11v1'
} as const

export type IconName = keyof typeof PATHS

export function Icon({ name, size = 18 }: { name: IconName; size?: number }): React.JSX.Element {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  )
}
