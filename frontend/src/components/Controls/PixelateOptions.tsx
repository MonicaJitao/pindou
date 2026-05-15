import { useEditorStore } from '../../stores/editorStore'
import { usePixelate } from '../../hooks/useImageProcess'

export default function PixelateOptions() {
  const imageId = useEditorStore(s => s.imageId)
  const maxColors = useEditorStore(s => s.maxColors)
  const dither = useEditorStore(s => s.dither)
  const setMaxColors = useEditorStore(s => s.setMaxColors)
  const setDither = useEditorStore(s => s.setDither)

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

      <label className="flex cursor-pointer select-none items-center gap-2">
        <input
          type="checkbox"
          checked={dither}
          onChange={e => setDither(e.target.checked)}
          className="accent-blue-500 shrink-0"
        />
        <div className="group relative min-w-0 flex-1">
          <div className="flex items-center gap-1.5 text-sm text-gray-600">
            <span className="shrink-0">Floyd-Steinberg 抖动</span>
            <span className="inline-flex size-4 shrink-0 cursor-help items-center justify-center rounded-full bg-gray-300 text-[10px] font-bold leading-none text-white">
              ?
            </span>
          </div>
          <span className="pointer-events-none invisible absolute left-0 right-0 top-full z-50 mt-1 max-w-full rounded bg-gray-800 p-2 text-xs leading-relaxed text-white opacity-0 shadow-lg transition-opacity group-hover:pointer-events-auto group-hover:visible group-hover:opacity-100">
            开启后会将每个像素的颜色误差分散到相邻像素，让颜色过渡更自然平滑，减少大色块断层。代价是生成速度稍慢，且图案细节会更随机。
          </span>
        </div>
      </label>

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
