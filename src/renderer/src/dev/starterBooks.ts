// Developer tool: the designs of the ready-made books that ship with the app.
// npm run build:packs turns each into resources/books/<file>.imeconbook.
// Positions are page fractions (0..1), like everywhere else in a book.
import type { FrameElement, FrameStyle, Page, PageElement, PageSize, ShapeElement, ShapeKind, ShapeStyle, StickerElement, TextElement, TextStyle } from '@shared/types'
import { defaultFrameStyle, defaultShapeStyle, defaultTextStyle, presetSize, uid } from '@/model/factory'
import type { PublishFields } from '@/store/packs'
import type { Theme } from './samplePhotos'

export interface StarterBook {
  id: string
  file: string
  theme: Theme
  fields: PublishFields
  pageSize: PageSize
  pages: Page[]
}

const polaroid = (borderWidthMm = 3): Partial<FrameStyle> => ({ borderWidthMm, borderColor: '#ffffff', shadow: true })
const rounded = (radiusMm = 4): Partial<FrameStyle> => ({ radiusMm })
const circle = (borderWidthMm = 4, borderColor = '#ffffff'): Partial<FrameStyle> => ({ radiusMm: 999, borderWidthMm, borderColor, shadow: true })

/** Element makers for one page size; `sq` gives the height that makes a width look square. */
function kit(size: PageSize) {
  const sq = (w: number): number => (w * size.widthMm) / size.heightMm
  return {
    sq,
    frame: (x: number, y: number, w: number, h: number, style: Partial<FrameStyle> = {}, rotation = 0): FrameElement => ({
      id: uid(), type: 'frame', x, y, w, h, rotation, image: null, style: { ...defaultFrameStyle(), ...style }
    }),
    /** A square frame (on the page), `w` wide. */
    sqFrame: (x: number, y: number, w: number, style: Partial<FrameStyle> = {}, rotation = 0): FrameElement => ({
      id: uid(), type: 'frame', x, y, w, h: sq(w), rotation, image: null, style: { ...defaultFrameStyle(), ...style }
    }),
    text: (x: number, y: number, w: number, text: string, style: Partial<TextStyle>, rotation = 0): TextElement => ({
      id: uid(), type: 'text', x, y, w, h: 0.1, rotation, text, style: { ...defaultTextStyle(), ...style }
    }),
    sticker: (id: string, x: number, y: number, w: number, rotation = 0, flipX = false): StickerElement => ({
      id: uid(), type: 'sticker', source: { kind: 'builtin', id }, x, y, w, h: sq(w), rotation, opacity: 1, flipX
    }),
    shape: (kind: ShapeKind, x: number, y: number, w: number, h: number, style: Partial<ShapeStyle>, rotation = 0): ShapeElement => ({
      id: uid(), type: 'shape', kind, x, y, w, h, rotation, style: { ...defaultShapeStyle(kind), ...style }
    }),
    page: (background: string, ...elements: PageElement[]): Page => ({ id: uid(), background, elements })
  }
}

/** cols × rows frames filling the box (x, y, w, h). */
function grid(make: ReturnType<typeof kit>['frame'], cols: number, rows: number, x: number, y: number, w: number, h: number, gap: number, style: Partial<FrameStyle> = {}): FrameElement[] {
  const fw = (w - (cols - 1) * gap) / cols
  const fh = (h - (rows - 1) * gap) / rows
  const out: FrameElement[] = []
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) out.push(make(x + c * (fw + gap), y + r * (fh + gap), fw, fh, style))
  return out
}

// ---------------------------------------------------------------- Birthday

function birthdayBook(): StarterBook {
  const size = presetSize('square')
  const { frame, text, sticker, shape, page } = kit(size)
  const coral = '#ff6b57'
  const purple = '#7c5cff'
  const muted = '#7a7d93'
  const pink = '#ffe8ec'
  const cream = '#fff6ec'
  const mint = '#e3f7f1'
  const lilac = '#efe8ff'
  const sun = '#fff3d1'
  const collage = (): FrameElement[] => [
    frame(0.08, 0.08, 0.42, 0.36, polaroid(), -6),
    frame(0.52, 0.1, 0.4, 0.34, polaroid(), 5),
    frame(0.3, 0.36, 0.42, 0.3, polaroid(), -2),
    frame(0.07, 0.6, 0.4, 0.32, polaroid(), 4),
    frame(0.53, 0.6, 0.4, 0.32, polaroid(), -5)
  ]
  return {
    id: 'imecon-birthday',
    file: 'birthday',
    theme: 'birthday',
    pageSize: size,
    fields: {
      name: 'Happy Birthday',
      category: 'Birthday',
      author: 'imecon',
      priceLabel: 'Free',
      description: 'Balloons, cake and confetti: a bright, playful book for any birthday party, from the big day to the last present.'
    },
    pages: [
      page(pink,
        sticker('flag', 0.04, -0.02, 0.42), sticker('flag', 0.54, -0.02, 0.42),
        frame(0.2, 0.17, 0.6, 0.52, polaroid(4), -3),
        sticker('balloon', 0.01, 0.3, 0.2, -10), sticker('balloon', 0.8, 0.36, 0.18, 10),
        text(0.06, 0.72, 0.88, 'Happy Birthday!', { fontFamily: 'Pacifico', fontSizePt: 40, color: coral }),
        text(0.15, 0.87, 0.7, 'Mia turns 7', { fontFamily: 'Fredoka', fontSizePt: 22, color: purple, bold: true })),
      page(cream,
        frame(0, 0, 1, 0.66),
        sticker('cake', 0.78, 0.55, 0.17),
        text(0.08, 0.71, 0.84, 'The big day', { fontFamily: 'Pacifico', fontSizePt: 34, color: coral }),
        text(0.12, 0.85, 0.76, 'Write about the morning here…', { fontFamily: 'Patrick Hand', fontSizePt: 18, color: muted })),
      page(mint,
        frame(0.07, 0.12, 0.42, 0.52, polaroid(), -4),
        frame(0.52, 0.2, 0.42, 0.52, polaroid(), 3),
        text(0.07, 0.69, 0.42, 'Getting ready', { fontFamily: 'Caveat', fontSizePt: 24 }, -4),
        text(0.52, 0.77, 0.42, 'First guests!', { fontFamily: 'Caveat', fontSizePt: 24 }, 3),
        sticker('star', 0.45, 0.04, 0.11, 12), sticker('sparkle', 0.06, 0.84, 0.1)),
      page(cream,
        shape('roundRect', 0.2, 0.04, 0.6, 0.12, { fill: coral }),
        text(0.2, 0.055, 0.6, 'Party time!', { fontFamily: 'Baloo 2', fontSizePt: 30, color: '#ffffff', bold: true }),
        sticker('confetti', 0.84, 0.01, 0.13),
        ...grid(frame, 2, 2, 0.06, 0.2, 0.88, 0.74, 0.025, rounded(4))),
      page(lilac,
        frame(0.17, 0.08, 0.66, 0.66, circle(4)),
        sticker('sparkle', 0.08, 0.07, 0.13), sticker('sparkle', 0.79, 0.6, 0.1, 20), sticker('star', 0.8, 0.1, 0.09, -12),
        text(0.1, 0.79, 0.8, 'Make a wish…', { fontFamily: 'Pacifico', fontSizePt: 34, color: purple })),
      page(pink, ...collage(), sticker('heart', 0.46, 0.89, 0.08, 10), sticker('confetti', 0.86, 0.02, 0.12)),
      page(sun,
        text(0.06, 0.04, 0.88, 'Presents!', { fontFamily: 'Baloo 2', fontSizePt: 34, color: coral, bold: true }),
        frame(0.06, 0.2, 0.56, 0.74, rounded(4)),
        frame(0.65, 0.2, 0.29, 0.36, rounded(4)),
        frame(0.65, 0.58, 0.29, 0.36, rounded(4)),
        sticker('gift', 0.8, 0.03, 0.13, 8), sticker('gift', 0.02, 0.82, 0.14, -8)),
      page(mint,
        text(0.06, 0.05, 0.88, 'Friends & family', { fontFamily: 'Pacifico', fontSizePt: 30, color: '#1f8f84' }),
        ...grid(frame, 3, 2, 0.06, 0.2, 0.88, 0.74, 0.03, polaroid(2))),
      page('#ffffff',
        frame(0, 0, 1, 1),
        sticker('heart', 0.84, 0.06, 0.1, 12),
        text(0.08, 0.78, 0.84, 'Best day ever!', { fontFamily: 'Pacifico', fontSizePt: 38, color: '#ffffff', shadow: true, shadowColor: 'rgba(0,0,0,0.55)' })),
      page(pink,
        sticker('flag', 0.04, -0.02, 0.42), sticker('flag', 0.54, -0.02, 0.42),
        frame(0.3, 0.2, 0.4, 0.4, polaroid(3), 3),
        sticker('balloon', 0.06, 0.3, 0.17, -8), sticker('balloon', 0.78, 0.26, 0.16, 8),
        text(0.1, 0.65, 0.8, 'Happy birthday,\nfrom all of us', { fontFamily: 'Pacifico', fontSizePt: 28, color: coral }),
        sticker('heart', 0.46, 0.86, 0.08))
    ]
  }
}

// ---------------------------------------------------------------- Travel

function travelBook(): StarterBook {
  const size = presetSize('a4-landscape')
  const { frame, sqFrame, text, sticker, shape, page } = kit(size)
  const navy = '#1d3557'
  const orange = '#e76f51'
  const teal = '#264653'
  const sand = '#f7f1e3'
  const aqua = '#e2f3f1'
  const muted = '#7a7d93'
  const heading = (y: number, value: string, color = orange, x = 0.05, w = 0.9, align: TextStyle['align'] = 'center'): TextElement =>
    text(x, y, w, value, { fontFamily: 'Amatic SC', fontSizePt: 44, bold: true, color, align })
  const rule = (y: number): ShapeElement => shape('rect', 0.62, y, 0.3, 0.003, { fill: '#d8cdb8' })
  return {
    id: 'imecon-travel',
    file: 'travel',
    theme: 'travel',
    pageSize: size,
    fields: {
      name: 'Our Summer Adventure',
      category: 'Travel',
      author: 'imecon',
      priceLabel: 'Free',
      description: 'A landscape travel journal with day-by-day pages, a postcard, a panorama, a food page and a route map for every stop.'
    },
    pages: [
      page(navy,
        frame(0.05, 0.08, 0.55, 0.84, rounded(3)),
        text(0.63, 0.2, 0.33, 'OUR SUMMER\nADVENTURE', { fontFamily: 'Amatic SC', fontSizePt: 54, bold: true, color: '#ffffff' }),
        text(0.63, 0.62, 0.33, 'Italy · July 2026', { fontFamily: 'Caveat', fontSizePt: 26, color: '#ffc94a' }),
        sticker('plane', 0.84, 0.05, 0.1, -10), sticker('pin', 0.755, 0.76, 0.07)),
      page(sand,
        shape('rect', 0.05, 0.08, 0.9, 0.84, { fill: '#ffffff', stroke: '#d8cdb8', strokeWidthMm: 0.6 }),
        frame(0.08, 0.13, 0.48, 0.74),
        shape('rect', 0.595, 0.16, 0.003, 0.68, { fill: '#d8cdb8' }),
        shape('rect', 0.81, 0.13, 0.11, 0.21, { fill: '#ffe3b3', stroke: orange, strokeWidthMm: 0.8, dashed: true }),
        sticker('palm', 0.825, 0.15, 0.08),
        text(0.62, 0.38, 0.3, 'Greetings from the coast!', { fontFamily: 'Caveat', fontSizePt: 28, color: navy, align: 'left', bold: true }),
        text(0.62, 0.53, 0.3, 'Write about your day here…', { fontFamily: 'Caveat', fontSizePt: 20, color: muted, align: 'left' }),
        rule(0.68), rule(0.75), rule(0.82)),
      page('#ffffff',
        heading(0.05, 'DAY 1', orange, 0.05, 0.34, 'left'),
        text(0.05, 0.2, 0.34, 'Arrival', { fontFamily: 'Playfair Display', fontSizePt: 26, italic: true, color: navy, align: 'left' }),
        text(0.05, 0.33, 0.33, 'Where you went, what you ate, who you met…', { fontFamily: 'Caveat', fontSizePt: 19, color: muted, align: 'left' }),
        frame(0.05, 0.55, 0.34, 0.39, rounded(3)),
        frame(0.42, 0.06, 0.53, 0.56, rounded(3)),
        frame(0.42, 0.65, 0.255, 0.29, rounded(3)),
        frame(0.695, 0.65, 0.255, 0.29, rounded(3))),
      page(aqua,
        frame(0, 0.1, 1, 0.62),
        sticker('bird', 0.88, 0.0, 0.07),
        text(0.05, 0.76, 0.9, 'The view from the top', { fontFamily: 'Playfair Display', fontSizePt: 32, italic: true, color: navy }),
        text(0.2, 0.88, 0.6, 'Worth every step of the climb.', { fontFamily: 'Caveat', fontSizePt: 20, color: muted })),
      page(sand,
        heading(0.04, 'LITTLE STREETS & BIG VIEWS', teal),
        frame(0.06, 0.24, 0.27, 0.66, polaroid(2.5), -2),
        frame(0.365, 0.22, 0.27, 0.66, polaroid(2.5), 1),
        frame(0.67, 0.24, 0.27, 0.66, polaroid(2.5), -1)),
      page('#ffffff',
        frame(0.05, 0.06, 0.53, 0.88, rounded(3)),
        heading(0.05, 'DAY 2', orange, 0.62, 0.33, 'left'),
        text(0.62, 0.19, 0.33, 'By the sea', { fontFamily: 'Playfair Display', fontSizePt: 26, italic: true, color: navy, align: 'left' }),
        sticker('palm', 0.88, 0.04, 0.07),
        frame(0.62, 0.34, 0.33, 0.28, rounded(3)),
        frame(0.62, 0.66, 0.33, 0.28, rounded(3))),
      page(teal,
        frame(0.05, 0.08, 0.28, 0.48, polaroid(), -5),
        frame(0.36, 0.05, 0.28, 0.48, polaroid(), 3),
        frame(0.67, 0.1, 0.28, 0.48, polaroid(), -2),
        frame(0.16, 0.52, 0.3, 0.4, polaroid(), 4),
        frame(0.54, 0.54, 0.3, 0.4, polaroid(), -4),
        sticker('camera', 0.87, 0.72, 0.08, 8)),
      page('#fff3d6',
        text(0.05, 0.04, 0.9, 'Things we ate', { fontFamily: 'Caveat', fontSizePt: 38, bold: true, color: orange }),
        ...[0.07, 0.3, 0.53, 0.76].flatMap((x) => [sqFrame(x, 0.21, 0.17, circle(3)), sqFrame(x, 0.56, 0.17, circle(3))]),
        sticker('icecream', 0.47, 0.86, 0.06)),
      page(aqua,
        heading(0.04, 'WHERE WE WENT', navy),
        ...[0.06, 0.375, 0.69].flatMap((x, i) => [
          frame(x, 0.3, 0.25, 0.45, rounded(5)),
          sticker('pin', x + 0.1, 0.19, 0.05),
          text(x, 0.79, 0.25, ['Rome', 'Florence', 'Venice'][i], { fontFamily: 'Caveat', fontSizePt: 24, color: navy, bold: true })
        ]),
        shape('arrow', 0.315, 0.5, 0.055, 0.05, { stroke: orange, dashed: true, strokeWidthMm: 1.2 }),
        shape('arrow', 0.63, 0.5, 0.055, 0.05, { stroke: orange, dashed: true, strokeWidthMm: 1.2 })),
      page(navy,
        frame(0.35, 0.08, 0.3, 0.56, polaroid(), -3),
        sticker('plane', 0.68, 0.1, 0.09, 15),
        text(0.1, 0.7, 0.8, 'UNTIL NEXT TIME', { fontFamily: 'Amatic SC', fontSizePt: 50, bold: true, color: '#ffffff' }))
    ]
  }
}

// ---------------------------------------------------------------- Baby's first year

function babyBook(): StarterBook {
  const size = presetSize('a4-portrait')
  const { frame, sqFrame, text, sticker, shape, page } = kit(size)
  const rose = '#ff7a9a'
  const blue = '#5aa9e6'
  const green = '#21a091'
  const purple = '#7c5cff'
  const gold = '#e09a1a'
  const ink = '#5b5f7a'
  const muted = '#7a7d93'
  const pink = '#fff0f3'
  const sky = '#eef7ff'
  const mint = '#effaf5'
  const lemon = '#fffbea'
  const lilac = '#f6f1ff'
  const title = (value: string, color: string): TextElement =>
    text(0.08, 0.04, 0.84, value, { fontFamily: 'Fredoka', fontSizePt: 34, bold: true, color })
  const note = { fontFamily: 'Patrick Hand', fontSizePt: 20, color: ink }
  return {
    id: 'imecon-baby-first-year',
    file: 'baby-first-year',
    theme: 'baby',
    pageSize: size,
    fields: {
      name: "Baby's First Year",
      category: 'Baby',
      author: 'imecon',
      priceLabel: 'Free',
      description: 'Soft pastels and month-by-month pages, from the first hello to the first birthday, with space for dates and little notes.'
    },
    pages: [
      page(pink,
        sqFrame(0.18, 0.13, 0.64, circle(5)),
        sticker('star', 0.08, 0.06, 0.12, -10), sticker('moon', 0.78, 0.05, 0.14), sticker('cloud', 0.04, 0.47, 0.17),
        text(0.08, 0.62, 0.84, "Baby's First Year", { fontFamily: 'Pacifico', fontSizePt: 40, color: rose }),
        text(0.15, 0.76, 0.7, "Little one's name", { fontFamily: 'Fredoka', fontSizePt: 24, color: muted }),
        sticker('footprints', 0.42, 0.85, 0.16)),
      page(sky,
        text(0.08, 0.04, 0.84, 'Hello, world!', { fontFamily: 'Pacifico', fontSizePt: 36, color: blue }),
        frame(0.1, 0.16, 0.8, 0.46, rounded(6)),
        shape('roundRect', 0.1, 0.66, 0.8, 0.27, { fill: '#ffffff' }),
        text(0.15, 0.69, 0.6, 'Born on: ……\nTime: ……\nWeight: ……\nLength: ……', { ...note, align: 'left' }),
        sticker('bunny', 0.7, 0.57, 0.19)),
      page(mint,
        title('Months 1–3', green),
        frame(0.08, 0.15, 0.56, 0.24, rounded(5)),
        text(0.67, 0.22, 0.26, 'Month 1\nFirst cuddles', note),
        frame(0.36, 0.43, 0.56, 0.24, rounded(5)),
        text(0.07, 0.5, 0.26, 'Month 2\nSleepy days', note),
        frame(0.08, 0.71, 0.56, 0.24, rounded(5)),
        text(0.67, 0.78, 0.26, 'Month 3\nThat first laugh', note)),
      page(lemon,
        title('Months 4–6', gold),
        sticker('rattle', 0.82, 0.02, 0.12, 10),
        frame(0.08, 0.13, 0.84, 0.4, rounded(5)),
        frame(0.08, 0.56, 0.41, 0.3, rounded(5)),
        frame(0.51, 0.56, 0.41, 0.3, rounded(5)),
        text(0.08, 0.89, 0.84, 'Rolling over, giggles and first foods', note)),
      page(pink,
        frame(0.12, 0.08, 0.76, 0.62, polaroid(5), -2),
        sticker('heart', 0.78, 0.04, 0.12, 12), sticker('sparkle', 0.05, 0.64, 0.11),
        text(0.1, 0.75, 0.8, 'First smile', { fontFamily: 'Pacifico', fontSizePt: 36, color: rose }),
        text(0.15, 0.87, 0.7, 'Date: ……', { ...note, color: muted })),
      page(sky,
        title('Months 7–9', blue),
        sticker('bear', 0.8, 0.0, 0.13, 8),
        ...grid(frame, 2, 3, 0.08, 0.14, 0.84, 0.81, 0.03, rounded(5))),
      page(mint,
        frame(0, 0, 1, 0.62),
        sticker('footprints', 0.08, 0.66, 0.14, -15), sticker('footprints', 0.78, 0.82, 0.14, 15),
        text(0.1, 0.67, 0.8, 'First steps', { fontFamily: 'Pacifico', fontSizePt: 36, color: green }),
        text(0.15, 0.79, 0.7, 'One step, two steps… off you go!', note)),
      page(lilac,
        title('Months 10–12', purple),
        frame(0.07, 0.14, 0.5, 0.3, polaroid(4), -4),
        frame(0.45, 0.3, 0.47, 0.28, polaroid(4), 4),
        frame(0.09, 0.51, 0.44, 0.26, polaroid(4), 3),
        frame(0.5, 0.64, 0.42, 0.28, polaroid(4), -3),
        sticker('butterfly', 0.08, 0.83, 0.13, -10)),
      page(lemon,
        text(0.08, 0.04, 0.84, 'My favourite things', { fontFamily: 'Pacifico', fontSizePt: 30, color: gold }),
        ...[0.15, 0.42, 0.69].flatMap((y) => [sqFrame(0.12, y, 0.32, circle(4)), sqFrame(0.56, y, 0.32, circle(4))])),
      page(pink,
        sticker('balloon', 0.05, 0.05, 0.18, -8), sticker('balloon', 0.77, 0.09, 0.17, 8),
        sqFrame(0.2, 0.15, 0.6, circle(5)),
        text(0.06, 0.63, 0.88, 'Happy 1st Birthday!', { fontFamily: 'Pacifico', fontSizePt: 36, color: rose }),
        sticker('cake', 0.39, 0.75, 0.22))
    ]
  }
}

// ---------------------------------------------------------------- Christmas

function christmasBook(): StarterBook {
  const size = presetSize('square')
  const { frame, text, sticker, page } = kit(size)
  const red = '#b8282f'
  const green = '#1f5f46'
  const cream = '#fbf6ee'
  const night = '#16244d'
  const light = '#fff6e0'
  const gold = '#ffd98a'
  const muted = '#7a7d93'
  const lobster = (y: number, value: string, color: string, pt = 34): TextElement =>
    text(0.06, y, 0.88, value, { fontFamily: 'Lobster', fontSizePt: pt, color })
  return {
    id: 'imecon-christmas',
    file: 'christmas',
    theme: 'christmas',
    pageSize: size,
    fields: {
      name: 'Merry Christmas',
      category: 'Holidays',
      author: 'imecon',
      priceLabel: 'Free',
      description: 'Rich reds and greens for the holidays: decorating the tree, Christmas Eve, presents, dinner, snow days and the New Year.'
    },
    pages: [
      page(red,
        frame(0.18, 0.1, 0.64, 0.56, polaroid(4), -2),
        sticker('snowflake', 0.05, 0.05, 0.1), sticker('snowflake', 0.86, 0.07, 0.08, 15),
        sticker('candycane', 0.05, 0.54, 0.13, -15), sticker('ornament', 0.78, 0.53, 0.14, 10),
        lobster(0.7, 'Merry Christmas', light, 44),
        text(0.15, 0.86, 0.7, 'The Smith family · 2026', { fontFamily: 'Playfair Display', fontSizePt: 18, italic: true, color: gold })),
      page(cream,
        frame(0.06, 0.06, 0.88, 0.6, rounded(4)),
        sticker('xmastree', 0.81, 0.5, 0.15),
        lobster(0.7, 'Decorating the tree', green),
        text(0.1, 0.84, 0.8, 'Write a memory here…', { fontFamily: 'Caveat', fontSizePt: 22, color: muted })),
      page(green,
        frame(0.06, 0.12, 0.42, 0.6, polaroid(), -3),
        frame(0.52, 0.18, 0.42, 0.6, polaroid(), 2),
        sticker('snowflake', 0.46, 0.03, 0.08), sticker('sparkle', 0.88, 0.04, 0.08),
        lobster(0.83, 'Christmas Eve', light)),
      page(cream,
        lobster(0.04, 'Presents!', red, 36),
        sticker('gift', 0.82, 0.02, 0.13, 8),
        ...grid(frame, 2, 2, 0.06, 0.19, 0.88, 0.75, 0.025, { radiusMm: 3, borderWidthMm: 1.5, borderColor: red })),
      page('#ffffff',
        frame(0, 0, 1, 1),
        lobster(0.07, 'Snow days', '#ffffff', 42),
        sticker('snowman', 0.78, 0.74, 0.18)),
      page(red,
        frame(0.06, 0.06, 0.56, 0.72, rounded(3)),
        frame(0.65, 0.06, 0.29, 0.35, rounded(3)),
        frame(0.65, 0.43, 0.29, 0.35, rounded(3)),
        lobster(0.83, 'Christmas dinner', light, 32)),
      page(cream,
        lobster(0.04, 'All together', green),
        sticker('ornament', 0.85, 0.01, 0.1, 10),
        ...grid(frame, 3, 2, 0.06, 0.2, 0.88, 0.74, 0.03, polaroid(2))),
      page(night,
        frame(0.08, 0.08, 0.42, 0.36, polaroid(), -6),
        frame(0.52, 0.1, 0.4, 0.34, polaroid(), 5),
        frame(0.3, 0.36, 0.42, 0.3, polaroid(), -2),
        frame(0.07, 0.6, 0.4, 0.32, polaroid(), 4),
        frame(0.53, 0.6, 0.4, 0.32, polaroid(), -5),
        sticker('snowflake', 0.02, 0.44, 0.07), sticker('snowflake', 0.9, 0.46, 0.06, 20), sticker('snowflake', 0.46, 0.9, 0.06)),
      page(green,
        frame(0.2, 0.07, 0.6, 0.6, circle(4, gold)),
        sticker('candycane', 0.06, 0.08, 0.12, -10), sticker('candycane', 0.82, 0.08, 0.12, 10, true),
        lobster(0.71, 'Warm and cosy', light),
        text(0.12, 0.84, 0.76, 'Hot chocolate, blankets and films', { fontFamily: 'Caveat', fontSizePt: 22, color: gold })),
      page(red,
        sticker('xmastree', 0.38, 0.08, 0.24),
        lobster(0.42, 'Happy New Year!', light, 44),
        frame(0.36, 0.62, 0.28, 0.28, polaroid(), 3),
        sticker('snowflake', 0.08, 0.08, 0.08), sticker('snowflake', 0.84, 0.12, 0.08, 20),
        sticker('snowflake', 0.12, 0.8, 0.07, 10), sticker('snowflake', 0.82, 0.78, 0.07))
    ]
  }
}

export const STARTER_BOOKS = (): StarterBook[] => [birthdayBook(), travelBook(), babyBook(), christmasBook()]
