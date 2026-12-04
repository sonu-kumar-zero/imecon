import { bookStore, DocContext } from '@/store/docStore'
import { saveBook } from '@/store/io'
import { LibraryPanel } from './library/LibraryPanel'
import { PageCanvas } from './PageCanvas'
import { PageStrip } from './PageStrip'
import { PropertiesPanel } from './props/PropertiesPanel'
import { Toolbar } from './Toolbar'
import { useEditorKeys } from './useEditorKeys'

const save = (saveAs: boolean): void => void saveBook(saveAs)

export function Editor(): React.JSX.Element {
  useEditorKeys(bookStore, save)
  return (
    <DocContext.Provider value={bookStore}>
      <div className="editor">
        <Toolbar />
        <LibraryPanel tabs={['photos', 'layouts', 'text', 'shapes', 'stickers']} />
        <main className="stage-area">
          <PageCanvas />
        </main>
        <PropertiesPanel />
        <PageStrip />
      </div>
    </DocContext.Provider>
  )
}
