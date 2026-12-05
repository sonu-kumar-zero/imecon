import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import './styles.css'

// Dropping a file outside a drop zone must not navigate the window away.
window.addEventListener('dragover', (e) => e.preventDefault())
window.addEventListener('drop', (e) => e.preventDefault())

// npm run build:packs starts the app only to build the bundled ready-made books, then quits.
if (import.meta.env.DEV) {
  window.imecon.devPackBuildDir().then(async (dir) => {
    if (!dir) return
    const { buildStarterPacks } = await import('./dev/buildPacks')
    try {
      await document.fonts.ready
      await buildStarterPacks(dir)
    } catch (err) {
      console.error('pack build failed', err)
    }
    window.imecon.devQuit()
  })
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
)
