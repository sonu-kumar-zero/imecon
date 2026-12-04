# Stage 2 — Templates, text, shapes and stickers

Status: **built 2026-12-04, waiting for your review.**

## What works

### Book editor
The left panel now has five tabs: **Photos, Layouts, Text, Shapes, Stickers**.

- **Layouts**
  - *My templates* and *Built-in* layouts, with a click to use one on the page.
  - **Save page as template**: saves the current page, with frames emptied, to *My templates*.
  - *Create or edit templates →* opens the Templates screen.
- **Text**
  - *Add a heading / subheading / body text*, plus six ready-made styles.
  - Double-click (or Enter) to type on the page. Esc or clicking outside finishes.
  - Properties:
    - font (10 bundled fonts plus every font on the computer, with search)
    - size, colour, bold, italic, alignment, line spacing
    - outline, shadow, highlight
- **Shapes**
  - *Add a photo frame*.
  - Basic: rectangle, rounded rectangle, circle, triangle.
  - Fun: star, heart, speech bubble, cloud.
  - Lines: line, arrow, double arrow.
  - Properties: fill, outline and width, dashed, opacity. Lines can switch between line, arrow and both ends.
- **Stickers**
  - *My stickers*: *Add my own (PNG)*. They're kept for every book; × removes one.
  - 33 built-in drawn stickers.
  - Emoji in six groups, plus a box to type or paste any emoji.
  - Click to add a sticker, or drag it onto the page. Properties: opacity, flip.
- **Every element:** move, resize, rotate, bring to front / send to back, copy, delete, undo/redo.

### Templates screen
Opened from **My Books → Templates**, or from **Templates** in the book editor's toolbar.

- Left: **New template**, *My templates*, *Built-in*.
- Edit with the same text, shape and sticker tools; frames show as "Photo frame" placeholders.
- Rename in the top bar; set the template's background colour on the right.
- Preview on **Square / Portrait / Landscape** pages.
- **Save** (Ctrl+S), **Duplicate**, **Delete**.
- A built-in template shows a badge, and its button reads **Save as my copy**. Built-ins never change.
- *Back to book* / *My Books* returns where you came from, and asks first if there are unsaved changes.

## Keyboard

| Key | Action |
|---|---|
| Ctrl+S | Save the book (or the template on the Templates screen) |
| Ctrl+Z / Ctrl+Shift+Z / Ctrl+Y | Undo / Redo |
| Ctrl+D | Duplicate the selected element |
| Arrow keys / Shift+Arrow keys | Nudge 1 mm / 10 mm |
| Enter | Type in the selected text box |
| Delete / Backspace | Delete the selected element |
| Esc | Finish typing or photo adjusting, or clear the selection |

## Where things are stored

| What | Where |
|---|---|
| User templates | `templates.json` in the app's data folder |
| User stickers | `stickers/` in the app's data folder |
| Stickers used in a book | Copied into the `.imecon` file, so the book works on any computer |

## Code map (new or changed in Stage 2)

| Path | What it does |
|---|---|
| `src/main/library.ts` | Template and sticker library storage |
| `src/renderer/src/store/docStore.ts` | One document store with undo/redo; separate instances for the book and the template being edited |
| `src/renderer/src/store/library.ts` | User templates and stickers in the UI |
| `src/renderer/src/store/app.ts` | Which screen is showing |
| `src/renderer/src/model/draw.ts` | Text, shape and sticker drawing shared by the editor, thumbnails and covers |
| `src/renderer/src/model/fonts.ts`, `shapes.ts`, `stickers.ts`, `emoji.ts` | Fonts, shape outlines, built-in stickers, emoji palette |
| `src/renderer/src/editor/nodes/` | Canvas pieces for frames, text, shapes, stickers |
| `src/renderer/src/editor/library/` | Left panel tabs |
| `src/renderer/src/editor/props/` | Right panel, including the font picker |
| `src/renderer/src/screens/TemplatesScreen.tsx` | Templates screen |

## Not in Stage 2 (coming next)

Stage 3: PDF / PNG / JPG export, flipbook viewer, installers for Windows, macOS and Linux.
