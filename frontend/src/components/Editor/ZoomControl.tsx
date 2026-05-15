import { ZoomIn, ZoomOut, Maximize } from 'lucide-react'
import { useEditorStore } from '../../stores/editorStore'

export default function ZoomControl() {
  const zoom = useEditorStore(s => s.zoom)
  const setZoom = useEditorStore(s => s.setZoom)

  return (
    <div className="flex items-center gap-1.5">
      <button
        onClick={() => setZoom(zoom / 1.25)}
        className="p-1 rounded hover:bg-gray-200 text-gray-600"
        title="缩小"
      >
        <ZoomOut size={14} />
      </button>

      <button
        onClick={() => setZoom(1)}
        className="px-1.5 py-0.5 rounded text-xs text-gray-600 hover:bg-gray-200 min-w-[3rem] text-center"
        title="重置缩放"
      >
        {Math.round(zoom * 100)}%
      </button>

      <button
        onClick={() => setZoom(zoom * 1.25)}
        className="p-1 rounded hover:bg-gray-200 text-gray-600"
        title="放大"
      >
        <ZoomIn size={14} />
      </button>

      <button
        onClick={() => setZoom(1)}
        className="p-1 rounded hover:bg-gray-200 text-gray-600"
        title="适应窗口"
      >
        <Maximize size={14} />
      </button>
    </div>
  )
}
