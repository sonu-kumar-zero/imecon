# imecon — Decisions

A log of product and technical decisions. Each entry says what was decided and when.

## 2026-12-04 — Initial decisions

| Area | Decision |
|---|---|
| Product | imecon is a desktop picture-book builder: users drag images onto pages to build a book, and can create and edit templates. |
| Tech stack | Electron + React |
| Language | TypeScript |
| Platforms | Windows, Linux, macOS |
| Page content | Images in frames, text / captions, shapes & stickers |
| Image sources | Drag from the computer, image library side panel, folder import |
| Page size | The user picks it per book (square, A4 portrait/landscape, custom) |
| Templates | A dedicated visual template editor **and** "save page as template" |
| Starter templates | Yes, about 8–10 built-in layouts (single photo, grid, collage, cover, …) |
| Image editing in a frame | Pan & zoom (crop), rotate / flip, filters (grayscale, sepia, brightness, contrast), frame style (border, rounded corners, shadow) |
| Output | Project file (save/reopen), PDF export, PNG/JPG export, in-app flipbook viewer |
| UI style | Light & playful |
| Delivery plan | Staged; the user reviews after each stage (see [design.md](design.md#stages)) |

## 2026-12-04 — Design approved

| Area | Decision |
|---|---|
| Design | The design in [design.md](design.md) is approved as written. |
| Project file | A single `.imecon` file: a zip holding `book.json`, `cover.png` and an `images/` folder. |
| Startup | The app opens on a **My Books** home screen listing recent books, with New Book and Open. |

## 2026-12-04 — Stage 1 built: choices made during the build (for your review)

These were small choices made while building Stage 1. None of them were asked about. Each is easy to change.

| Area | What was done | Alternative |
|---|---|---|
| Closing with unsaved changes | Warns with *Cancel* / *Close without saving* | Add a *Save* button to that warning |
| Moving a photo inside its frame | Double-click the photo (or *Move & zoom photo*), drag to move, scroll to zoom, Esc to finish | Always pan when dragging a photo |
| Dropping several photos on a frame | The first fills the frame, the rest go into the library | Fill the next empty frames too |
| Dropping on empty space | Creates a new frame shaped like the photo | Only allow drops onto frames |
| Changing a page's layout | Photos already on the page move into the new frames, in order | Clear the page |
| Frames | Can be moved, resized and rotated freely on any page | Lock frames to the template |
| Page size | Fixed once the book is created | Allow changing it later |
| Undo | Up to 100 steps; slider drags count as one step | — |
| Photos | Copied into the book, so the book still works if the originals move | Link to the original files |
| Version control | A git repository was created in the project | — |

## 2026-12-04 — Version control

| Area | Decision |
|---|---|
| Git | The project uses git. Work is committed step by step, one commit per logical piece of work. |
