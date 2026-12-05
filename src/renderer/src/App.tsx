import { useEffect } from 'react'
import { useApp } from './store/app'
import { useLibrary } from './store/library'
import { Home } from './screens/Home'
import { TemplatesScreen } from './screens/TemplatesScreen'
import { Editor } from './editor/Editor'
import { Viewer } from './screens/Viewer'
import { Gallery } from './screens/Gallery'
import { PackDialog } from './screens/PackDialog'
import { openPath } from './store/packs'

export function App(): React.JSX.Element {
  const screen = useApp((s) => s.screen)
  useEffect(() => {
    useLibrary.getState().refresh()
    // A book (or ready-made book) double-clicked in the file manager, at startup or while running.
    window.imecon.takeStartupFile().then((path) => {
      if (path) openPath(path)
    })
    return window.imecon.onOpenFile((path) => openPath(path))
  }, [])
  return (
    <>
      {screen === 'viewer' ? <Viewer /> : screen === 'templates' ? <TemplatesScreen /> : screen === 'gallery' ? <Gallery /> : screen === 'home' ? <Home /> : <Editor />}
      <PackDialog />
    </>
  )
}
