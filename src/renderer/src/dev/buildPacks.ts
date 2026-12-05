// Developer tool (npm run build:packs): fill each starter design with sample pictures,
// then publish it through the normal publish code into resources/books.
import type { Asset, Book } from '@shared/types'
import { fitTextHeights, newFrameImage, uid } from '@/model/factory'
import { buildPack } from '@/store/packs'
import { samplePhoto } from './samplePhotos'
import { STARTER_BOOKS } from './starterBooks'

const api = window.imecon

export async function buildStarterPacks(dir: string): Promise<void> {
  for (const def of STARTER_BOOKS()) {
    await api.newSession()
    const assets: Asset[] = []
    let seed = 0
    for (const p of def.pages) {
      for (const e of p.elements) {
        if (e.type !== 'frame') continue
        const aspect = (e.w * def.pageSize.widthMm) / (e.h * def.pageSize.heightMm)
        const photo = await samplePhoto(def.theme, seed++, aspect)
        const file = await api.devWriteImage(`${uid()}.jpg`, photo.bytes)
        const asset: Asset = { id: uid(), file, name: `Sample ${seed}`, width: photo.width, height: photo.height, kind: 'photo' }
        assets.push(asset)
        e.image = newFrameImage(asset.id)
      }
    }
    const now = new Date().toISOString()
    const book: Book = { version: 1, id: uid(), title: def.fields.name, pageSize: def.pageSize, pages: def.pages, assets, createdAt: now, updatedAt: now }
    fitTextHeights(book.pages, book.pageSize)
    const req = await buildPack(book, def.id, def.fields)
    const path = await api.packPublish({ ...req, path: `${dir}/${def.file}.imeconbook` })
    console.log('built', path)
  }
}
