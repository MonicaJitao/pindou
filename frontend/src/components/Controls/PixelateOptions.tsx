import { useEditorStore } from '../../stores/editorStore'
import { usePixelate } from '../../hooks/useImageProcess'

export default function PixelateOptions() {
  const imageId = useEditorStore(s => s.imageId)
  const maxColors = useEditorStore(s => s.maxColors)
  const setMaxColors = useEditorStore(s => s.setMaxColors)

  const { mutate: pixelate, isPending, error } = usePixelate()

  const canPixelate = !!imageId && !isPending

  return (
    <div className="space-y-3">
      <div>
        <div className="flex justify-between text-xs text-gray-500 mb-1">
          <span>最大颜色数</span>
          <span className="font-medium text-gray-700">{maxColors}</span>
        </div>
        <input
          type="range"
          min={2}
          max={60}
          value={maxColors}
          onChange={e => setMaxColors(Number(e.target.value))}
          className="w-full accent-blue-500"
        />
        <div className="flex justify-between text-xs text-gray-300 mt-0.5">
          <span>2</span>
          <span>60</span>
        </div>
      </div>

      <button
        onClick={() => pixelate()}
        disabled={!canPixelate}
        className={[
          'w-full py-2 rounded-lg text-sm font-medium transition-colors',
          canPixelate
            ? 'bg-blue-500 text-white hover:bg-blue-600'
            : 'bg-gray-100 text-gray-400 cursor-not-allowed',
        ].join(' ')}
      >
        {isPending ? (
          <span className="flex items-center justify-center gap-2">
            <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            生成中…
          </span>
        ) : (
          '生成拼豆图案'
        )}
      </button>

      {!imageId && (
        <p className="text-xs text-gray-400 text-center">请先上传图片</p>
      )}
      {error && (
        <p className="text-xs text-red-500">
          {(error as Error).message || '生成失败，请重试'}
        </p>
      )}
    </div>
  )
}
