import { Icon } from '@/components/Icon'
import { ShapeIcon } from '@/components/Previews'
import { newFrame, newShape } from '@/model/factory'
import { SHAPE_KINDS } from '@/model/shapes'
import { useDoc, useDocApi } from '@/store/docStore'

const GROUPS = [
  { id: 'basic', label: 'Basic shapes' },
  { id: 'fun', label: 'Fun shapes' },
  { id: 'lines', label: 'Lines & arrows' }
] as const

export function ShapesTab(): React.JSX.Element {
  const api = useDocApi()
  const pageSize = useDoc((s) => s.book!.pageSize)
  return (
    <div className="library-body">
      <button className="btn small block" onClick={() => api.getState().addElement(newFrame(pageSize))}>
        <Icon name="image" /> Add a photo frame
      </button>
      {GROUPS.map((g) => (
        <div key={g.id}>
          <h4 className="panel-heading">{g.label}</h4>
          <div className="shape-grid">
            {SHAPE_KINDS.filter((s) => s.group === g.id).map((s) => (
              <button key={s.kind} className="shape-btn" title={s.label} onClick={() => api.getState().addElement(newShape(pageSize, s.kind))}>
                <ShapeIcon kind={s.kind} />
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}
