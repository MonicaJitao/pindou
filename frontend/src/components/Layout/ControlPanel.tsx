import PaletteSelector from '../Controls/PaletteSelector'
import BoardSizeControl from '../Controls/BoardSizeControl'
import PixelateOptions from '../Controls/PixelateOptions'
import DropZone from '../Upload/DropZone'
import RemoveBgButton from '../Controls/RemoveBgButton'
import AnalyzeButton from '../Controls/AnalyzeButton'
import { useEditorStore } from '../../stores/editorStore'

export default function ControlPanel() {
  const paletteId = useEditorStore(s => s.paletteId)
  const setPaletteId = useEditorStore(s => s.setPaletteId)
  const imageId = useEditorStore(s => s.imageId)

  return (
    <aside className="w-72 bg-gray-50 border-r border-gray-200 flex flex-col gap-4 p-4 overflow-y-auto shrink-0">
      <section>
        <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
          上传图片
        </h2>
        <DropZone />
      </section>

      {imageId && (
        <section>
          <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
            AI 辅助（可选）
          </h2>
          <div className="rounded-lg bg-white border border-gray-200 p-3 flex flex-col gap-2">
            <RemoveBgButton />
            <AnalyzeButton />
          </div>
        </section>
      )}

      <section>
        <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
          豆板尺寸
        </h2>
        <div className="rounded-lg bg-white border border-gray-200 p-3">
          <BoardSizeControl />
        </div>
      </section>

      <section>
        <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
          调色板
        </h2>
        <div className="rounded-lg bg-white border border-gray-200 p-3">
          <PaletteSelector value={paletteId} onChange={setPaletteId} />
        </div>
      </section>

      <section>
        <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
          生成选项
        </h2>
        <div className="rounded-lg bg-white border border-gray-200 p-3">
          <PixelateOptions />
        </div>
      </section>
    </aside>
  )
}
