import { useEffect } from 'react'
import { useApp } from './store/app'
import { useLibrary } from './store/library'
import { Home } from './screens/Home'
import { TemplatesScreen } from './screens/TemplatesScreen'
import { Editor } from './editor/Editor'

export function App(): React.JSX.Element {
  const screen = useApp((s) => s.screen)
  useEffect(() => {
    useLibrary.getState().refresh()
  }, [])
  if (screen === 'templates') return <TemplatesScreen />
  return screen === 'home' ? <Home /> : <Editor />
}
