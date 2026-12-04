import { useEffect } from 'react'
import { useApp } from './store/app'
import { useLibrary } from './store/library'
import { Home } from './screens/Home'
import { TemplatesScreen } from './screens/TemplatesScreen'
import { Editor } from './editor/Editor'
import { Viewer } from './screens/Viewer'
import { openBook } from './store/io'

export function App(): React.JSX.Element {
  const screen = useApp((s) => s.screen)
  useEffect(() => {
    useLibrary.getState().refresh()
    // A book double-clicked in the file manager, at startup or while running.
    window.imecon.takeStartupFile().then((path) => {
      if (path) openBook(path)
    })
    return window.imecon.onOpenFile((path) => openBook(path))
  }, [])
  if (screen === 'viewer') return <Viewer />
  if (screen === 'templates') return <TemplatesScreen />
  return screen === 'home' ? <Home /> : <Editor />
}
