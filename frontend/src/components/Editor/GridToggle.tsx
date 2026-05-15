import { Grid3x3, EyeOff } from 'lucide-react'
import { useEditorStore } from '../../stores/editorStore'

const GRID_COLORS = [
  { label: '灰色', value: '#cccccc' },
  { label: '黑色', value: '#000000' },
  { label: '白色', value: '#ffffff' },
  { label: '红色', value: '#ef4444' },
]

export default function GridToggle() {
  const showGrid = useEditorStore(s => s.showGrid)
  const setShowGrid = useEditorStore(s => s.setShowGrid)
  const gridColor = useEditorStore(s => s.gridColor)
  const setGridColor = useEditorStore(s => s.setGridColor)

  return (
    <div className="flex items-center gap-2">
      <button
        onClick={() => setShowGrid(!showGrid)}
        className={`flex items-center gap-1 px-2 py-1 rounded text-xs transition-colors ${
          showGrid
            ? 'bg-blue-100 text-blue-700'
            : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
        }`}
        title={showGrid ? '隐藏网格' : '显示网格'}
      >
        {showGrid ? <Grid3x3 size={14} /> : <EyeOff size={14} />}
        <span>网格</span>
      </button>

      {showGrid && (
        <div className="flex items-center gap-1">
          {GRID_COLORS.map(c => (
            <button
              key={c.value}
              onClick={() => setGridColor(c.value)}
              className={`w-4 h-4 rounded-sm border ${
                gridColor === c.value ? 'border-blue-500 ring-1 ring-blue-300' : 'border-gray-300'
              }`}
              style={{ backgroundColor: c.value }}
              title={c.label}
            />
          ))}
        </div>
      )}
    </div>
  )
}
