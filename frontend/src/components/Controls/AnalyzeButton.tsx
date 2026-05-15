import { useEditorStore } from '../../stores/editorStore'
import { useAnalyzeImage } from '../../hooks/useAI'
import { Sparkles } from 'lucide-react'

export default function AnalyzeButton() {
  const imageId = useEditorStore(s => s.imageId)
  const analyzeResult = useEditorStore(s => s.analyzeResult)
  const { mutate, isPending, error } = useAnalyzeImage()

  if (!imageId) return null

  return (
    <div className="flex flex-col gap-1">
      <div className="relative group/tip">
        <button
          onClick={() => mutate()}
          disabled={isPending}
          className={[
            'flex items-center justify-center gap-2 w-full rounded-md px-3 py-2 text-sm font-medium transition-colors',
            isPending
              ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
              : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50 hover:border-gray-300',
          ].join(' ')}
        >
        {isPending ? (
          <>
            <div className="w-4 h-4 border-2 border-gray-400 border-t-transparent rounded-full animate-spin" />
            <span>识别中…</span>
          </>
        ) : (
          <>
            <Sparkles size={15} />
            <span>AI 识别主题</span>
          </>
        )}
      </button>
        <div className="absolute left-1/2 -translate-x-1/2 bottom-full mb-2 w-52 px-2.5 py-1.5 rounded-md bg-gray-800 text-white text-xs leading-relaxed opacity-0 pointer-events-none group-hover/tip:opacity-100 transition-opacity z-10">
          AI 分析图片内容，自动推荐合适的豆板尺寸和颜色数量
          <div className="absolute left-1/2 -translate-x-1/2 top-full w-0 h-0 border-x-4 border-x-transparent border-t-4 border-t-gray-800" />
        </div>
      </div>
      {analyzeResult && (
        <div className="rounded-md bg-blue-50 border border-blue-100 p-2 text-xs text-blue-800 space-y-0.5">
          <p>
            <span className="font-medium">主体：</span>
            {analyzeResult.subject}
          </p>
          <p>
            <span className="font-medium">风格：</span>
            {analyzeResult.style}
          </p>
          <p>
            <span className="font-medium">建议尺寸：</span>
            {analyzeResult.suggested_board_size.w}×{analyzeResult.suggested_board_size.h}
          </p>
          <p>
            <span className="font-medium">建议颜色数：</span>
            {analyzeResult.suggested_max_colors}
          </p>
          {analyzeResult.description_zh && (
            <p className="text-blue-600 italic">{analyzeResult.description_zh}</p>
          )}
          <p className="text-blue-500 text-xs">参数已自动预填，可手动调整</p>
        </div>
      )}

      {error && (
        <p className="text-xs text-red-500 text-center">
          {(error as Error).message || '识别失败，请检查 API Key 配置'}
        </p>
      )}
    </div>
  )
}
