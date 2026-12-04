# Stage 3 — Export, flipbook viewer and installers

Status: **built 2026-12-04, waiting for your review.**

## What works

### Export (toolbar → **Export**)
- **PDF**
  - Quality: **Print** (300 dpi) or **Screen** (150 dpi).
  - **Bleed**: adds 3 mm around every page. Photo frames and rectangles that touch the page edge run into it, so no white edge shows after cutting.
  - **Crop marks**: thin lines at each corner, outside the bleed, showing where to cut.
  - The PDF records the trim and bleed sizes (TrimBox / BleedBox), which print shops read.
- **Images**
  - **PNG** or **JPG** (JPG has a quality slider).
  - Pages: **all**, **this page**, or a list like `2-5, 8`.
  - Width: 1080, 2048 or 4096 px, or **Print** (300 dpi at the book's real size).
  - You pick a folder. Files are named `Book title - page 02.png`.
- In both, empty photo frames are left out. A progress bar shows each page, and **Show in folder** opens the result.

### Flipbook viewer (toolbar → **Preview**)
- The cover on its own, then two-page spreads. Pages turn with a page curl. Drag a corner or click a page edge.
- Opens at the page you're on in the editor.
- Controls: **Back**, previous / next, page number, **Slideshow** (3, 5 or 8 seconds per spread, stops at the end), page sound on/off (remembered), **Fullscreen**.
- In fullscreen the controls hide until you point at them.

| Key | Action |
|---|---|
| → / Space / Page Down | Next |
| ← / Page Up | Previous |
| Home / End | First / last page |
| F | Fullscreen on/off |
| Esc | Leave fullscreen, then back to the editor |
| Two-finger sideways swipe | Turn the page |

### Opening `.imecon` files
- Double-clicking a `.imecon` file opens it in imecon. The installers register the file type.
- If imecon is already running, the book opens in that window. It asks first if the current book has unsaved changes.

### App icon and installers

| File (in `dist/`) | For |
|---|---|
| `imecon-0.1.0-setup.exe` | Windows installer (lets you choose the install folder) |
| `imecon-0.1.0-portable.exe` | Windows, no install |
| `imecon-0.1.0-x86_64.AppImage` | Linux, any distribution |
| `imecon-0.1.0-amd64.deb` | Debian / Ubuntu |
| `imecon-0.1.0.dmg` | macOS: configured, but it must be built on a Mac (`npm run dist:mac`) |

## Building the installers

| Command | Builds | Where |
|---|---|---|
| `npm run dist:linux` | AppImage + .deb | Linux or WSL |
| `npm run dist:win` | Windows setup + portable | Windows (on Linux it needs wine) |
| `npm run dist:win-wsl` | Windows setup + portable | WSL: runs the Windows build with the Windows copy of Node, no wine needed |
| `npm run dist:mac` | .dmg | a Mac |

The installers are not code-signed. On first run, Windows SmartScreen shows "Windows protected your PC" (choose *More info → Run anyway*), and macOS needs right-click → *Open*.

## Tested
- Automated runs check:
  - PDF page count, page size, trim box and bleed box.
  - Image count, file names and pixel sizes.
  - Viewer page turning and its labels.
  - Opening a book passed on the command line.
- Screenshots were checked for: the viewer, a page mid-turn, a print PDF with bleed and crop marks.
- The Stage 1 and Stage 2 tests still pass.
- The packaged Linux app and the packaged Windows app were both started, and both opened a book.

## Code map (new or changed in Stage 3)

| Path | What it does |
|---|---|
| `src/renderer/src/model/export.ts` | PDF (pdf-lib) and image export |
| `src/renderer/src/model/render.ts` | Page drawing, now with bleed |
| `src/renderer/src/editor/ExportDialog.tsx` | Export dialog |
| `src/renderer/src/screens/Viewer.tsx` | Flipbook viewer (page-flip library) |
| `src/renderer/src/model/sound.ts` | Page-turn sound, made in code (no sound file) |
| `src/main/index.ts` | Export file saving, opening files from the command line / file manager, window icon |
| `package.json` → `build` | Installer settings and file association |
| `scripts/dist-win-from-wsl.sh` | Windows build from WSL |
| `build/icon.png`, `resources/icon.png` | App icon (1024 px for installers, 256 px for the window) |
