// The open book's images live in a working folder under the app's data folder.
// Saving zips that folder (plus book.json and cover.png) into a .imecon file;
// opening unzips a .imecon file into a fresh working folder.
import { app, nativeImage } from 'electron'
import { randomUUID } from 'crypto'
import { promises as fs, existsSync } from 'fs'
import { basename, extname, join } from 'path'
import JSZip from 'jszip'
import { Book, IMAGE_EXTENSIONS, ImportedFile, OpenResult, RecentBook, SaveRequest } from '@shared/types'

const MAX_RECENT = 20

let workDir = ''

function workRoot(): string {
  return join(app.getPath('userData'), 'work')
}

export function imagesDir(): string {
  return join(workDir, 'images')
}

/** Remove working folders left over from earlier runs. */
export async function cleanWorkRoot(): Promise<void> {
  await fs.rm(workRoot(), { recursive: true, force: true })
}

/** Start an empty working folder for a new or newly opened book. */
export async function newSession(): Promise<void> {
  if (workDir) await fs.rm(workDir, { recursive: true, force: true })
  workDir = join(workRoot(), randomUUID())
  await fs.mkdir(imagesDir(), { recursive: true })
}

export function isImagePath(p: string): boolean {
  return IMAGE_EXTENSIONS.includes(extname(p).slice(1).toLowerCase())
}

/** Copy image files into the working folder under unique names. */
export async function importFiles(paths: string[]): Promise<ImportedFile[]> {
  if (!workDir) await newSession()
  const out: ImportedFile[] = []
  for (const p of paths) {
    if (!isImagePath(p)) continue
    try {
      const file = `${randomUUID()}${extname(p).toLowerCase()}`
      await fs.copyFile(p, join(imagesDir(), file))
      out.push({ file, name: basename(p) })
    } catch (err) {
      console.error('import failed', p, err)
    }
  }
  return out
}

export async function listImagesInFolder(dir: string): Promise<string[]> {
  const entries = await fs.readdir(dir, { withFileTypes: true })
  return entries
    .filter((e) => e.isFile() && isImagePath(e.name))
    .map((e) => join(dir, e.name))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
}

function dataUrlToBuffer(dataUrl: string): Buffer {
  return Buffer.from(dataUrl.slice(dataUrl.indexOf(',') + 1), 'base64')
}

function smallCover(png: Buffer): string | undefined {
  const img = nativeImage.createFromBuffer(png)
  if (img.isEmpty()) return undefined
  return 'data:image/jpeg;base64,' + img.resize({ width: 320 }).toJPEG(82).toString('base64')
}

export async function saveBook(req: SaveRequest, path: string): Promise<void> {
  const zip = new JSZip()
  zip.file('book.json', JSON.stringify(req.book, null, 2))
  let coverPng: Buffer | null = null
  if (req.cover) {
    coverPng = dataUrlToBuffer(req.cover)
    zip.file('cover.png', coverPng)
  }
  const images = zip.folder('images')!
  for (const asset of req.book.assets) {
    const src = join(imagesDir(), basename(asset.file))
    if (existsSync(src)) images.file(asset.file, await fs.readFile(src))
  }
  const data = await zip.generateAsync({ type: 'nodebuffer', compression: 'STORE' })
  // Write to a temp file first so a failed save never corrupts the existing book.
  const tmp = `${path}.saving`
  await fs.writeFile(tmp, data)
  await fs.rename(tmp, path)
  await addRecent({
    path,
    title: req.book.title,
    pageCount: req.book.pages.length,
    openedAt: new Date().toISOString(),
    cover: coverPng ? smallCover(coverPng) : undefined
  })
}

export async function openBook(path: string): Promise<OpenResult> {
  const zip = await JSZip.loadAsync(await fs.readFile(path))
  const json = zip.file('book.json')
  if (!json) throw new Error('This file is not an imecon book (book.json is missing).')
  const book = JSON.parse(await json.async('string')) as Book
  if (book.version !== 1 || !Array.isArray(book.pages)) {
    throw new Error('This book was made by a newer or unknown version of imecon.')
  }
  await newSession()
  const files = Object.values(zip.files).filter((f) => !f.dir && f.name.startsWith('images/'))
  for (const f of files) {
    await fs.writeFile(join(imagesDir(), basename(f.name)), await f.async('nodebuffer'))
  }
  const coverFile = zip.file('cover.png')
  const cover = coverFile ? smallCover(await coverFile.async('nodebuffer')) : undefined
  await addRecent({
    path,
    title: book.title,
    pageCount: book.pages.length,
    openedAt: new Date().toISOString(),
    cover
  })
  return { path, book }
}

// ---- Recent books (My Books screen) ----

function recentFile(): string {
  return join(app.getPath('userData'), 'recent.json')
}

async function readRecent(): Promise<RecentBook[]> {
  try {
    return JSON.parse(await fs.readFile(recentFile(), 'utf8')) as RecentBook[]
  } catch {
    return []
  }
}

async function writeRecent(list: RecentBook[]): Promise<void> {
  await fs.mkdir(app.getPath('userData'), { recursive: true })
  await fs.writeFile(recentFile(), JSON.stringify(list.slice(0, MAX_RECENT)))
}

async function addRecent(entry: RecentBook): Promise<void> {
  const all = await readRecent()
  const old = all.find((r) => r.path === entry.path)
  if (!entry.cover && old?.cover) entry.cover = old.cover
  await writeRecent([entry, ...all.filter((r) => r.path !== entry.path)])
}

export async function listRecent(): Promise<RecentBook[]> {
  return (await readRecent()).filter((r) => existsSync(r.path))
}

export async function removeRecent(path: string): Promise<void> {
  await writeRecent((await readRecent()).filter((r) => r.path !== path))
}
