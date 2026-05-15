import { useEditorStore } from '../../stores/editorStore'
import PixelCanvas from '../Editor/PixelCanvas'
import GridToggle from '../Editor/GridToggle'
import ZoomControl from '../Editor/ZoomControl'

export default function CanvasArea() {
  const pixelGrid = useEditorStore(s => s.pixelGrid)
  const imagePreviewUrl = useEditorStore(s => s.imagePreviewUrl)
  const patternId = useEditorStore(s => s.patternId)

  if (!imagePreviewUrl && !pixelGrid) {
    return (
      <main className="flex-1 bg-gray-100 flex items-center justify-center overflow-hidden">
        <div className="text-center text-gray-400">
          <div className="w-24 h-24 mx-auto mb-4 rounded-xl bg-gray-200 flex items-center justify-center">
            <span className="text-4xl">🧩</span>
          </div>
          <p className="text-sm">上传图片后，像素预览将显示在这里</p>
        </div>
      </main>
    )
  }

  if (!pixelGrid) {
    return (
      <main className="flex-1 bg-gray-100 flex items-center justify-center overflow-hidden">
        <div className="text-center text-gray-400">
          <img
            src={imagePreviewUrl!}
            alt="已上传图片"
            className="max-w-xs max-h-64 mx-auto mb-4 rounded-lg shadow-sm"
          />
          <p className="text-sm">调整参数后点击「生成图案」查看像素预览</p>
        </div>
      </main>
    )
  }

  return (
    <main className="flex-1 bg-gray-100 flex flex-col overflow-hidden">
      <div className="flex items-center justify-between px-3 py-1.5 bg-white border-b border-gray-200">
        <GridToggle />
        <div className="flex items-center gap-3">
          {patternId && (
            <span className="text-xs text-gray-400 font-mono">
              {patternId.slice(0, 8)}
            </span>
          )}
          <ZoomControl />
        </div>
      </div>
      <div className="flex-1 overflow-hidden">
        <PixelCanvas />
      </div>
    </main>
  )
}
