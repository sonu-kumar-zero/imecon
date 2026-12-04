// Fonts: a bundled set that looks the same on every computer, plus the computer's own fonts.
import '@fontsource/nunito/400.css'
import '@fontsource/nunito/700.css'
import '@fontsource/nunito/400-italic.css'
import '@fontsource/nunito/700-italic.css'
import '@fontsource/fredoka/400.css'
import '@fontsource/fredoka/700.css'
import '@fontsource/baloo-2/400.css'
import '@fontsource/baloo-2/700.css'
import '@fontsource/pacifico/400.css'
import '@fontsource/caveat/400.css'
import '@fontsource/caveat/700.css'
import '@fontsource/patrick-hand/400.css'
import '@fontsource/amatic-sc/400.css'
import '@fontsource/amatic-sc/700.css'
import '@fontsource/lobster/400.css'
import '@fontsource/playfair-display/400.css'
import '@fontsource/playfair-display/700.css'
import '@fontsource/playfair-display/400-italic.css'
import '@fontsource/playfair-display/700-italic.css'
import '@fontsource/indie-flower/400.css'
import type { TextStyle } from '@shared/types'

export interface BundledFont {
  family: string
  /** What kind of font, shown in the picker. */
  kind: string
}

export const BUNDLED_FONTS: BundledFont[] = [
  { family: 'Nunito', kind: 'Rounded' },
  { family: 'Fredoka', kind: 'Rounded' },
  { family: 'Baloo 2', kind: 'Bubbly' },
  { family: 'Patrick Hand', kind: 'Handwriting' },
  { family: 'Caveat', kind: 'Handwriting' },
  { family: 'Indie Flower', kind: 'Handwriting' },
  { family: 'Pacifico', kind: 'Script' },
  { family: 'Lobster', kind: 'Script' },
  { family: 'Amatic SC', kind: 'Tall' },
  { family: 'Playfair Display', kind: 'Elegant' }
]

export const DEFAULT_FONT = 'Nunito'
/** Each computer's own colour emoji font (Windows, macOS, Linux). */
export const EMOJI_FONTS = '"Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji"'

export const isBundledFont = (family: string): boolean => BUNDLED_FONTS.some((f) => f.family === family)

const PT_TO_MM = 25.4 / 72

export function fontPx(style: Pick<TextStyle, 'fontSizePt'>, pxPerMm: number): number {
  return style.fontSizePt * PT_TO_MM * pxPerMm
}

/** CSS/canvas font string. Emoji inside text fall back to the computer's emoji font. */
export function fontString(style: Pick<TextStyle, 'fontFamily' | 'bold' | 'italic'>, px: number): string {
  return `${style.italic ? 'italic ' : ''}${style.bold ? 700 : 400} ${px.toFixed(2)}px "${style.fontFamily}", ${EMOJI_FONTS}, sans-serif`
}

const requested = new Set<string>()

/**
 * Canvas text does not reliably trigger web-font loading, so ask for it.
 * When fonts finish loading, document.fonts fires 'loadingdone' and the canvas redraws.
 */
export function requestFont(font: string, text: string): void {
  const key = `${font}|${text.length > 40 ? text.slice(0, 40) : text}`
  if (requested.has(key)) return
  requested.add(key)
  if (!document.fonts.check(font, text)) document.fonts.load(font, text).catch(() => {})
}

/** Wait until the fonts for these texts are ready (used before rendering thumbnails/covers). */
export async function loadFonts(items: { font: string; text: string }[]): Promise<void> {
  await Promise.all(items.map((i) => document.fonts.load(i.font, i.text || 'A').catch(() => [])))
}

// ---- Fonts installed on this computer ----

interface LocalFontData {
  family: string
}

let systemFonts: Promise<string[]> | null = null

export function listSystemFonts(): Promise<string[]> {
  if (!systemFonts) {
    const query = (window as unknown as { queryLocalFonts?: () => Promise<LocalFontData[]> }).queryLocalFonts
    systemFonts = query
      ? query()
          .then((fonts) => [...new Set(fonts.map((f) => f.family))].filter((f) => !isBundledFont(f)).sort((a, b) => a.localeCompare(b)))
          .catch(() => [])
      : Promise.resolve([])
  }
  return systemFonts
}
