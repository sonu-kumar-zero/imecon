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
  book: 'M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2zM4 21V5'
} as const

export type IconName = keyof typeof PATHS

export function Icon({ name, size = 18 }: { name: IconName; size?: number }): React.JSX.Element {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  )
}
