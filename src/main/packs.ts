// Ready-made books ("packs"). Bundled packs ship in resources/books; packs the user
// imports or publishes are copied into the app's data folder. See PackMeta in types.ts
// for what a .imeconbook file holds.
import { app, nativeImage } from 'electron'
import { existsSync, promises as fs } from 'fs'
import { basename, join } from 'path'
import JSZip from 'jszip'
import { Book, PACK_EXTENSION, PackInfo, PackMeta, PublishRequest } from '@shared/types'
import { imagesDir, newSession } from './workspace'

const bundledDir = (): string => join(app.getAppPath(), 'resources', 'books')
const userDir = (): string => join(app.getPath('userData'), 'books')

interface Entry {
  info: PackInfo
  path: string
}

/** Pack id → entry. Read once, then kept up to date by import/remove/publish. */
let cache: Map<string, Entry> | null = null

async function readZip(path: string): Promise<JSZip> {
  return JSZip.loadAsync(await fs.readFile(path))
}

async function readMeta(zip: JSZip): Promise<PackMeta> {
  const f = zip.file('pack.json')
  if (!f || !zip.file('book.json')) throw new Error('This file is not an imecon ready-made book.')
  const meta = JSON.parse(await f.async('string')) as PackMeta
  if (meta.format !== 1 || !meta.id) throw new Error('This ready-made book was made by a newer or unknown version of imecon.')
  return meta
}

function previewNames(zip: JSZip): string[] {
  return Object.keys(zip.files)
    .filter((n) => n.startsWith('previews/') && !zip.files[n].dir)
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
}

function smallJpeg(buf: Buffer, width: number): string {
  const img = nativeImage.createFromBuffer(buf)
  if (img.isEmpty()) return ''
  return 'data:image/jpeg;base64,' + img.resize({ width }).toJPEG(82).toString('base64')
}

async function loadEntry(path: string, source: PackInfo['source']): Promise<Entry> {
  const zip = await readZip(path)
  const meta = await readMeta(zip)
  const first = previewNames(zip)[0]
  const cover = first ? smallJpeg(await zip.file(first)!.async('nodebuffer'), 420) : ''
  return { path, info: { ...meta, source, cover } }
}

async function packFiles(dir: string): Promise<string[]> {
  try {
    return (await fs.readdir(dir)).filter((n) => n.endsWith(`.${PACK_EXTENSION}`)).map((n) => join(dir, n))
  } catch {
    return []
  }
}

async function entries(): Promise<Map<string, Entry>> {
  if (cache) return cache
  const map = new Map<string, Entry>()
  // User copies come second so an imported update of a bundled book wins.
  for (const [dir, source] of [[bundledDir(), 'bundled'], [userDir(), 'imported']] as const) {
    for (const path of await packFiles(dir)) {
      try {
        const e = await loadEntry(path, source)
        map.set(e.info.id, e)
      } catch (err) {
        console.warn('skipping pack', path, err)
      }
    }
  }
  cache = map
  return map
}

export async function listPacks(): Promise<PackInfo[]> {
  return [...(await entries()).values()].map((e) => e.info)
}

export async function packPreviews(id: string): Promise<string[]> {
  const e = (await entries()).get(id)
  if (!e) return []
  const zip = await readZip(e.path)
  const out: string[] = []
  for (const n of previewNames(zip)) out.push('data:image/jpeg;base64,' + (await zip.file(n)!.async('base64')))
  return out
}

/** Copy a pack file into the user's books (replacing an older copy of the same pack). */
async function install(src: string): Promise<PackInfo> {
  const meta = await readMeta(await readZip(src))
  await fs.mkdir(userDir(), { recursive: true })
  const target = join(userDir(), `${meta.id.replace(/[^\w-]/g, '_')}.${PACK_EXTENSION}`)
  if (src !== target) await fs.copyFile(src, target)
  const e = await loadEntry(target, 'imported')
  ;(await entries()).set(e.info.id, e)
  return e.info
}

/** Import pack files. Returns the ones that worked; throws the first error if none did. */
export async function importPacks(paths: string[]): Promise<PackInfo[]> {
  const out: PackInfo[] = []
  let firstError: unknown = null
  for (const p of paths) {
    try {
      out.push(await install(p))
    } catch (err) {
      firstError ??= err
    }
  }
  if (!out.length && firstError) throw firstError
  return out
}

/** Remove an imported pack. Bundled packs can't be removed. */
export async function removePack(id: string): Promise<void> {
  const map = await entries()
  const e = map.get(id)
  if (!e || e.info.source !== 'imported') return
  await fs.rm(e.path, { force: true })
  cache = null
}

/** Unpack a pack's design images into a new working folder and return its design. */
export async function startPack(id: string): Promise<Book | null> {
  const e = (await entries()).get(id)
  if (!e) return null
  const zip = await readZip(e.path)
  const book = JSON.parse(await zip.file('book.json')!.async('string')) as Book
  await newSession()
  // Only images/ is copied: the sample photos exist only inside the preview pictures.
  for (const f of Object.values(zip.files)) {
    if (f.dir || !f.name.startsWith('images/')) continue
    await fs.writeFile(join(imagesDir(), basename(f.name)), await f.async('nodebuffer'))
  }
  return book
}

function dataUrlToBuffer(dataUrl: string): Buffer {
  return Buffer.from(dataUrl.slice(dataUrl.indexOf(',') + 1), 'base64')
}

/** Write a pack file to `path`, then add it to the user's books unless it is a bundled one. */
export async function writePack(req: PublishRequest, path: string, addToLibrary: boolean): Promise<void> {
  const zip = new JSZip()
  zip.file('pack.json', JSON.stringify(req.meta, null, 2))
  zip.file('book.json', JSON.stringify(req.book, null, 2))
  const images = zip.folder('images')!
  for (const a of req.book.assets) {
    const src = join(imagesDir(), basename(a.file))
    if (existsSync(src)) images.file(a.file, await fs.readFile(src))
  }
  const previews = zip.folder('previews')!
  req.previews.forEach((p, i) => previews.file(`${String(i + 1).padStart(2, '0')}.jpg`, dataUrlToBuffer(p)))
  const data = await zip.generateAsync({ type: 'nodebuffer', compression: 'STORE' })
  const tmp = `${path}.saving`
  await fs.writeFile(tmp, data)
  await fs.rename(tmp, path)
  if (addToLibrary) await install(path)
  else cache = null
}
