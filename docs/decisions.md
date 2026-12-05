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

## 2026-12-04 — Stage 1 approved, Stage 2 decisions

| Area | Decision |
|---|---|
| Stage 1 | Approved, including the build choices listed above. |
| Template editor | Its own **Templates** screen, opened from My Books and from the book editor. Create, edit, rename, duplicate and delete templates there. |
| Built-in templates | Never change. Editing one and saving makes a copy in *My templates*. |
| Template contents | Everything: photo frames, text boxes, shapes, stickers and a background colour. |
| Text: fonts | A set of fonts bundled with the app, **and** the fonts installed on the user's computer. |
| Text: styling | Basic (size, colour, bold, italic, alignment, line spacing) **and** fancy (outline, shadow, highlight behind the text). |
| Shapes | Basic (rectangle, rounded rectangle, ellipse, triangle), fun (star, heart, speech bubble, cloud), and lines & arrows (solid or dashed). |
| Stickers | A built-in sticker set, emoji, and the user's own PNG stickers. |
| User stickers | Kept in an app-wide library, available in every book. A sticker is copied into a book when it's used there. |

## 2026-12-04 — Stage 2 built: choices made during the build (for your review)

None of these were asked about. Each is easy to change.

| Area | What was done | Alternative |
|---|---|---|
| Bundled fonts | Nunito, Fredoka, Baloo 2, Patrick Hand, Caveat, Indie Flower, Pacifico, Lobster, Amatic SC, Playfair Display (all free OFL fonts) | A different set |
| Emoji | Drawn with the computer's own emoji font (Segoe on Windows, Apple on Mac, Noto on Linux), so emoji look a little different on each system. A bundled emoji font was tried but drew nothing. | Ship emoji as pictures (e.g. Twemoji), identical everywhere |
| Text size | In points (print size). The same text is the same printed size on any page size. | Size relative to the page |
| Text box height | Grows and shrinks with the text. Corner handles resize the text; side handles change the width. | Fixed-height boxes |
| Empty text | A text box left empty after typing is removed | Keep empty boxes |
| Templates on other page shapes | Positions stretch to the new shape. Stickers keep their own shape; drawn shapes (heart, star…) stretch. | Keep shapes' proportions too |
| Changing a page's layout | Photos **and text** already on the page move into the new layout's frames and text boxes, in order | Only photos move |
| Templates screen preview | Square / Portrait / Landscape buttons, to see how a template fits each shape | — |
| Starter templates | *Cover* now has a title; two new ones: *Title page* (text + stickers) and *Photo with caption* (13 in total) | — |
| Deleting | Deleting a template or a library sticker doesn't change books that already used it | — |
| New shortcuts | Ctrl+D duplicate, arrow keys nudge 1 mm (Shift = 10 mm), Enter edits the selected text | — |
| Adding the same thing twice | The new one is placed slightly down-right so it isn't hidden behind the first | — |

## 2026-12-04 — Stage 2 approved, Stage 3 decisions

| Area | Decision |
|---|---|
| Stage 2 | Approved, including the build choices listed above. |
| PDF export | Choose quality each time: **Print** (300 dpi) or **Screen** (150 dpi). Optional **3 mm bleed** and **crop marks** for print shops. |
| Image export | Choose **PNG or JPG** (JPG with a quality setting), **which pages** (all, current, or a range), and **image size**. |
| Flipbook viewer | **Two-page spreads** like a real book: the cover alone, then left + right pages, turning with a 3D page curl. |
| Viewer extras | Fullscreen, slideshow (auto-turn), soft page-turn sound (can be muted), arrow keys / clicking page edges / touchpad swipe. |
| Viewer entry | A **Preview** button in the book editor's toolbar. |
| Installers | Windows setup `.exe`, Windows portable `.exe`, Linux AppImage + `.deb`, macOS `.dmg` (configured; must be built on a Mac). |
| `.imecon` files | Double-clicking a `.imecon` file opens it in imecon; the installers register the file type with its own icon. |
| App icon | **A — Photo book** (chosen from three options in `docs/icon-options/`): coral-to-yellow tile with an open book, a photo on the left page, a heart and star on the right. |

## 2026-12-04 — Stage 3 built: choices made during the build (for your review)

None of these were asked about. Each is easy to change.

| Area | What was done | Alternative |
|---|---|---|
| PDF pages | Each page is one picture (JPEG, 92% quality) at the chosen dpi, so it looks exactly like the editor. Text is not selectable in the PDF. | Real PDF text (selectable, sharper at any zoom, but fonts and effects would need to be redone for PDF) |
| Bleed | 3 mm. Frames and rectangles touching an edge (within 0.5 mm, not rotated) are stretched into it; other things are not. The background colour always fills it. | 5 mm, or a user setting |
| Crop marks | 5 mm long, 2 mm outside the bleed, 0.25 pt black | — |
| Empty frames | Left out of PDFs, images and the viewer | Show them as light boxes |
| Image names | `Book title - page 02.png`, into a folder you pick | Ask for each file |
| Viewer start | Opens at the page you're on in the editor | Always open at the cover |
| Viewer look | Dark background, so the pages stand out; no white page shown next to the cover | Light background |
| Page sound | Made in code (a soft paper swish), on by default, the on/off choice is remembered | A recorded sound file |
| Slideshow | 5 s per spread by default (3 / 5 / 8), stops at the last page | Loop back to the cover |
| Installer type | Windows setup asks where to install (not one-click), installs for the current user | One-click install |
| App ID | `app.imecon.desktop` | — |
| Package author / maintainer | "imecon": your name and email are **not** in the packages | Your name / email |
| Homepage | The .deb format requires one; set to the placeholder `https://imecon.invalid` | Your real website or repository |
| License | None set (shows "unknown" in the .deb) | e.g. MIT, or proprietary |
| Code signing | None (Windows SmartScreen and macOS Gatekeeper will warn on first run) | Buy and add signing certificates |
| Windows build | Built from WSL by the Windows copy of Node (no wine) | Install wine in WSL |
| Runtime packages | Only `jszip` ships as a separate package; everything else is bundled into the app's code (installed app 7 MB plus Electron) | — |

## 2026-12-04 — Stage 3 approved

| Area | Decision |
|---|---|
| Stage 3 | Approved, including the build choices listed above. The homepage stays the placeholder `https://imecon.invalid`, with no license and no code signing, until you choose otherwise. |
| Plan | All three planned stages are done. |

## 2026-12-04 — Ready-made books (prebuilt photo books)

Whole designed books (cover, page layouts, text, stickers, backgrounds) that a user starts from and fills with their own photos. These are meant to become the product's main selling point: new ones will be made and given away or sold.

| Area | Decision |
|---|---|
| Filling photos | The book opens with **empty frames**; the user drags their photos into them as usual. |
| Getting books | A set of **free books ships inside the app**, and books can also come as a **pack file** (`.imeconbook`) that is imported (Import button or double-click). Pack files are what will later be given away or sold online. No store or payments yet. |
| Making books | **Designed in the app**: make a normal book, then **Publish as ready-made book…** exports a pack file. Photos in its frames are used only for the preview pictures. |
| Previews | Cards and the preview window show the pages **filled with sample photos**, so the book looks finished. The bundled books use generated illustrated placeholder pictures (no stock-photo licensing). |
| Starter set | **Birthday**, **Travel / Vacation**, **Baby's first year**, **Christmas / Holidays**. |
| Page size | A book opens at the size it was designed for; the start dialog lets the user rename it and pick another size (layouts stretch to fit). |
| On Home | A **"Start from a ready-made book"** row above My Books; **See all** opens a gallery with categories and a page-by-page preview. |
| Protection | **Light**: a book started from a pack can't be published as a new pack, and the pack's sample photos are never copied into user books. Easy to get around for a determined person; real licensing comes with the store. |

## 2026-12-04 — Ready-made books built: choices made during the build (for your review)

None of these were asked about. Each is easy to change.

| Area | What was done | Alternative |
|---|---|---|
| Book sizes | Birthday and Christmas square, Travel A4 landscape, Baby's first year A4 portrait; 10 pages each | Other sizes, more pages |
| Sample text | Example names and places the user types over: "Mia turns 7", "Italy · July 2026", "The Smith family · 2026", "Rome / Florence / Venice" | Neutral wording like "Your name here" |
| New stickers | Confetti, Snowflake, Christmas tree, Bauble, Candy cane, Snowman, Map pin, Suitcase, Palm tree, Baby rattle, Baby feet, added to the Stickers tab for everyone. The Cloud sticker's stray black shape was fixed. | Keep them for the bundled books only |
| Categories | Fixed list: Birthday, Travel, Baby, Holidays, Wedding, Family, Pets, School, Other | Free text |
| Price label | Free text shown on the card (default "Free"); nothing is charged | — |
| Publish button | In the editor toolbar, next to Export | In a menu |
| After publishing | The pack is also added to your own ready-made books | Only save the file |
| Updating | Publishing the same book again updates the same pack by default (a tick box) | Always a new pack |
| "Made by" | Remembered for the next publish | — |
| Previews | JPEG, 1100 px on the long side, empty frames shown as placeholders | Bigger or smaller |
| Bundled vs imported | An imported pack with the same id as a bundled one replaces it in the list (so updates work); bundled books can't be removed | — |
| Home row | Shows up to 10; bundled books first, then yours, by name | Newest first |
