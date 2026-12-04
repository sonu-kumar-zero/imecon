// App-wide data that is shared by every book: the user's templates and sticker library.
import { app, nativeImage } from 'electron'
import { randomUUID } from 'crypto'
import { existsSync, promises as fs } from 'fs'
import { basename, extname, join } from 'path'
import { LibrarySticker, STICKER_EXTENSIONS, Template } from '@shared/types'
import { imagesDir } from './workspace'

const dataDir = (): string => app.getPath('userData')
const templatesFile = (): string => join(dataDir(), 'templates.json')
export const stickersDir = (): string => join(dataDir(), 'stickers')
const stickersFile = (): string => join(stickersDir(), 'stickers.json')

async function readJson<T>(file: string, fallback: T): Promise<T> {
  try {
    return JSON.parse(await fs.readFile(file, 'utf8')) as T
  } catch {
    return fallback
  }
}

/** Write via a temp file so a crash never leaves half a file behind. */
async function writeJson(file: string, data: unknown): Promise<void> {
  await fs.mkdir(join(file, '..'), { recursive: true })
  await fs.writeFile(`${file}.tmp`, JSON.stringify(data, null, 1))
  await fs.rename(`${file}.tmp`, file)
}

// ---- Templates ----

export async function listTemplates(): Promise<Template[]> {
  return readJson<Template[]>(templatesFile(), [])
}

export async function saveTemplate(t: Template): Promise<void> {
  const list = await listTemplates()
  const saved: Template = { ...t, builtIn: false, updatedAt: new Date().toISOString() }
  const i = list.findIndex((x) => x.id === t.id)
  if (i >= 0) list[i] = saved
  else list.push(saved)
  await writeJson(templatesFile(), list)
}

export async function deleteTemplate(id: string): Promise<void> {
  await writeJson(templatesFile(), (await listTemplates()).filter((t) => t.id !== id))
}

// ---- Sticker library ----

export async function listStickers(): Promise<LibrarySticker[]> {
  return (await readJson<LibrarySticker[]>(stickersFile(), [])).filter((s) => existsSync(join(stickersDir(), s.file)))
}

async function addStickerFile(src: string, name: string): Promise<LibrarySticker | null> {
  const img = nativeImage.createFromPath(src)
  if (img.isEmpty()) return null
  const { width, height } = img.getSize()
  await fs.mkdir(stickersDir(), { recursive: true })
  const sticker: LibrarySticker = { id: randomUUID(), file: `${randomUUID()}${extname(src).toLowerCase()}`, name, width, height }
  await fs.copyFile(src, join(stickersDir(), sticker.file))
  return sticker
}

export async function importStickers(paths: string[]): Promise<LibrarySticker[]> {
  const added: LibrarySticker[] = []
  for (const p of paths) {
    if (!STICKER_EXTENSIONS.includes(extname(p).slice(1).toLowerCase())) continue
    const s = await addStickerFile(p, basename(p, extname(p)))
    if (s) added.push(s)
  }
  if (added.length) await writeJson(stickersFile(), [...(await listStickers()), ...added])
  return added
}

export async function deleteSticker(id: string): Promise<void> {
  const list = await listStickers()
  const s = list.find((x) => x.id === id)
  if (s) await fs.rm(join(stickersDir(), basename(s.file)), { force: true })
  await writeJson(stickersFile(), list.filter((x) => x.id !== id))
}

/** Copy library stickers into the open book's images folder. Returns stickerId → new file name. */
export async function stickersToBook(ids: string[]): Promise<Record<string, string>> {
  const list = await listStickers()
  const out: Record<string, string> = {}
  for (const id of ids) {
    const s = list.find((x) => x.id === id)
    if (!s) continue
    const file = `${randomUUID()}${extname(s.file)}`
    await fs.copyFile(join(stickersDir(), basename(s.file)), join(imagesDir(), file))
    out[id] = file
  }
  return out
}

/** Add an image from the open book to the sticker library. */
export async function bookImageToLibrary(file: string, name: string): Promise<LibrarySticker | null> {
  const s = await addStickerFile(join(imagesDir(), basename(file)), name)
  if (s) await writeJson(stickersFile(), [...(await listStickers()), s])
  return s
}
