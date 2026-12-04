import { useBook } from './store/bookStore'
import { Home } from './screens/Home'
import { Editor } from './editor/Editor'

export function App(): React.JSX.Element {
  const screen = useBook((s) => s.screen)
  return screen === 'home' ? <Home /> : <Editor />
}
