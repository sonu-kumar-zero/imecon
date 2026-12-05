# Ready-made books

Ready-made books are complete designs (cover, page layouts, text, stickers and backgrounds) that a
user starts from and fills with their own photos. Decisions are in [decisions.md](decisions.md).

## Using one

1. On Home, the **Start from a ready-made book** row shows the books; **See all** opens the gallery
   with categories.
2. Click a book to see every page (arrows, the page strip, or ← → keys).
3. Give your book a title, keep **As designed** or pick another page size, and click
   **Start this book**.
4. The book opens in the editor with empty frames. Drag your photos in and change anything.

To add a `.imeconbook` file you were given or bought: **Import…** in the gallery, drag it onto the
gallery, or double-click it (once imecon is installed). Books you add appear under **Added by you**
and can be removed from their preview window. Removing one keeps the books you already made from it.

## Making and publishing one

1. Make a normal book with **New book**. Put photos in the frames: they are used only for the
   preview pictures.
2. Click **Publish** in the editor's toolbar. Fill in name, category, price label, "Made by" and
   a description, then choose where to save the `.imeconbook` file.
3. The file is what you share or sell. It is also added to your own ready-made books, so you can
   check how it looks.
4. Publishing the same book again offers to **update** the earlier version (same pack id), so an
   imported older copy is replaced rather than duplicated.

A book started from a ready-made book can't be published (light protection, see decisions).

## The bundled books

`resources/books/*.imeconbook` ship with the app. They are generated, not hand-made:

- `src/renderer/src/dev/starterBooks.ts`: the four designs (page fractions, fonts, colours).
- `src/renderer/src/dev/samplePhotos.ts`: illustrated stand-in pictures drawn on a canvas, built from
  the built-in stickers. No stock photos, so no licensing questions.
- `npm run build:packs` opens the app in development mode, fills every frame with a sample
  picture, publishes each book through the normal publish code into `resources/books/`, then
  quits. Commit the changed `.imeconbook` files.

Books you design in the app can also be shipped: copy their `.imeconbook` file into `resources/books/`.

## The pack file

A `.imeconbook` file is a zip:

| Entry | What |
|---|---|
| `pack.json` | Name, category, description, author, price label, page size, page and photo counts (`PackMeta` in `src/shared/types.ts`) |
| `book.json` | The design: an ordinary book whose frames are all empty |
| `images/` | Images the design itself shows (your own stickers). Never photos |
| `previews/01.jpg …` | Every page drawn with the sample photos, 1100 px on the long side |

Code: `src/main/packs.ts` (reading, importing, writing), `src/renderer/src/store/packs.ts` (list, start,
publish), `screens/PackDialog.tsx`, `screens/Gallery.tsx`, `editor/PublishDialog.tsx`.

## Not built yet

A store or online catalogue, payments, and licence checks. The **price label** is only text on the card.
