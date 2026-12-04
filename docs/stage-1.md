# Stage 1 — Book editor

Status: **built 2026-12-04, waiting for your review.**

## What works

- **My Books** start screen: recent books with cover previews, *New book*, *Open a book…*, remove a book from the list (the file is kept).
- **New book** dialog: title plus page size (Square 210 × 210 mm, A4 portrait, A4 landscape, custom 50–1000 mm).
- **Photo library** (left, *Photos* tab):
  - add photos with *+ Photos*, *Folder*, or by dragging files from your computer onto the panel or the page
  - drag a photo onto a frame; double-click a photo to fill the selected (or first empty) frame
  - a tick marks photos already used; × removes a photo from the book
- **11 starter layouts** (*Layouts* tab): Blank, Full page, Single photo, Cover, Two side by side, Two stacked, One big two small, Three columns, Grid of four, Grid of six, Scrapbook collage.
- **Page canvas**: select, move, resize and rotate frames; drop photos onto frames or onto empty space.
- **Photo in a frame** (right panel): move & zoom (crop), rotate left/right, flip, remove.
  - Filters: black & white, sepia, brightness, contrast.
  - Frame style: border width and colour, rounded corners, shadow.
  - Arrange: bring to front, send to back, delete.
- **Page strip** (bottom): pick a page, add, duplicate, delete, drag to reorder.
- **Page background colour.**
- **Undo / redo** (Ctrl+Z, Ctrl+Shift+Z or Ctrl+Y), **Save** (Ctrl+S), **Save as** (Ctrl+Shift+S).
- **Save / open `.imecon`** files with a first-page cover.

## Keyboard

| Key | Action |
|---|---|
| Ctrl+S / Ctrl+Shift+S | Save / Save as |
| Ctrl+Z / Ctrl+Shift+Z / Ctrl+Y | Undo / Redo |
| Delete / Backspace | Delete the selected frame |
| Esc | Finish adjusting a photo, or clear the selection |

## Code map

| Path | What it does |
|---|---|
| `src/main/index.ts` | Window, `imecon://` image protocol, dialogs, IPC |
| `src/main/workspace.ts` | Working folder, importing, `.imecon` save/open, recent books |
| `src/preload/index.ts` | Safe bridge (`window.imecon`) between the UI and the main process |
| `src/shared/types.ts` | Book data model shared by both sides |
| `src/renderer/src/store/bookStore.ts` | App state and undo/redo |
| `src/renderer/src/store/io.ts` | Save, open, import |
| `src/renderer/src/model/` | Layout math, starter templates, image loading, canvas renderer |
| `src/renderer/src/editor/` | Editor screen: canvas, panels, page strip, toolbar |
| `src/renderer/src/screens/` | My Books and New Book |

## Not in Stage 1 (coming next)

- Stage 2: template editor, save page as template, text, shapes & stickers.
- Stage 3: PDF / PNG / JPG export, flipbook viewer, installers.
