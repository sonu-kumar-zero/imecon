# imecon — Design

Status: **approved 2026-12-04** (see [decisions.md](decisions.md)).

## Tech

- **Electron + React + TypeScript**, built with Vite (`electron-vite`).
- **electron-builder** makes the installers: Windows `.exe`, macOS `.dmg`, Linux `AppImage` / `.deb`.
- **Zustand** holds the app state, with undo/redo.
- **Konva** (`react-konva`) draws the page canvas. It handles drag, resize, rotate, clipping images to frames, filters and exporting a page to an image.

## Screens

- **My Books** (start screen): recent books as cover cards, plus *New Book* (opens the page-size picker) and *Open…*.
- **Editor**: layout below.

## Editor layout

```
┌────────────────────────────────────────────────────────────────┐
│ imecon   New  Open  Save  Undo  Redo        Preview  Export ▾  │
├──────────┬──────────────────────────────────────┬──────────────┤
│ Library  │                                      │ Properties   │
│ [Images] │          ┌──────────────┐            │ (selected    │
│ [Templ.] │          │  page canvas │            │  frame/text/ │
│ [Shapes] │          │  drop images │            │  shape)      │
│  thumbs… │          └──────────────┘            │ zoom, filter │
│ +Import  │                                      │ border, font │
├──────────┴──────────────────────────────────────┴──────────────┤
│ Pages: [1] [2] [3] [+]   (drag to reorder)                      │
└────────────────────────────────────────────────────────────────┘
```

## Data model

- **Book**: page size, a list of pages, and an image library.
- **Page**: a background and a list of *elements*.
- **Element** is one of three kinds:
  - **frame**: a slot that holds an image, with crop (pan/zoom), rotation/flip, filters, and border/radius/shadow.
  - **text**: a caption.
  - **shape**: a rectangle, circle, star or other decoration.
- **Template**: a saved list of elements with no image content. Positions are stored as **percentages**, so one template fits any page size.
  - Applying a template to a page copies its elements onto the page.
  - "Save page as template" does the reverse.

## Files

- **Project file `.imecon`**: one zip holding `book.json`, `cover.png` (first-page preview for My Books) and an `images/` folder, so a book stays portable when moved or sent.
- **Recent books** for the My Books screen are kept in the app's data folder.
- **User templates** live in the app's data folder, so they are available in every book.

## Stages

1. **Book editor** (done): new book with a page-size picker; image library (drag from the computer, import files, import a folder); drag images into frames; ~10 starter templates; page strip; pan/zoom/rotate/flip/filters/frame style; undo/redo; save/open.
2. **Templates and content** (done): visual template editor, "save page as template", text boxes, shapes & stickers.
3. **Output** (built, waiting for review): PDF export, PNG/JPG export, flipbook viewer with page-turn animation, installers for all three platforms.

## Testing

- Development runs on WSL with WSLg, so the app launches as a Linux window.
- Windows installers are built from WSL with the Windows copy of Node (`npm run dist:win-wsl`). Building the macOS one requires a Mac.
