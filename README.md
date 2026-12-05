# imecon

A desktop app for making picture books: drag your photos onto pages, pick or build layouts, and save the book as a `.imecon` file.

Built with Electron, React and TypeScript. Runs on Windows, macOS and Linux.

## Run it

```bash
npm install
npm run dev        # start with live reload
```

If `npm run dev` says *Electron uninstall*, the Electron download was skipped during install. Run:

```bash
node node_modules/electron/install.js
```

## Other commands

| Command | What it does |
|---|---|
| `npm run build` | Build into `out/` |
| `npm run preview` | Build, then run the built app |
| `npm run typecheck` | Type-check all code |
| `npm run dist:linux` | Linux AppImage and .deb, into `dist/` |
| `npm run dist:win` | Windows installer and portable .exe (on Windows) |
| `npm run dist:win-wsl` | The same Windows files, built from WSL |
| `npm run dist:mac` | macOS .dmg (on a Mac) |
| `npm run build:packs` | Rebuild the bundled ready-made books in `resources/books/` (opens the app briefly) |

## Docs

- [docs/decisions.md](docs/decisions.md) lists every decision made so far.
- [docs/design.md](docs/design.md) is the overall design.
- [docs/stage-1.md](docs/stage-1.md) covers what Stage 1 includes and where the code lives.
- [docs/stage-2.md](docs/stage-2.md) covers templates, text, shapes and stickers.
- [docs/stage-3.md](docs/stage-3.md) covers export, the flipbook viewer and the installers.
- [docs/ready-made-books.md](docs/ready-made-books.md) covers ready-made books: using them, publishing new ones, and the pack file.
