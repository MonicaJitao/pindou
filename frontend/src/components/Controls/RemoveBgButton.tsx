import { useEditorStore } from '../../stores/editorStore'
import { useRemoveBg } from '../../hooks/useAI'
import { Scissors } from 'lucide-react'

export default function RemoveBgButton() {
  const imageId = useEditorStore(s => s.imageId)
  const { mutate, isPending, error, isSuccess } = useRemoveBg()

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
            <span>抠图中…</span>
          </>
        ) : (
          <>
            <Scissors size={15} />
            <span>AI 抠图</span>
          </>
        )}
      </button>
        <div className="absolute left-1/2 -translate-x-1/2 bottom-full mb-2 w-48 px-2.5 py-1.5 rounded-md bg-gray-800 text-white text-xs leading-relaxed opacity-0 pointer-events-none group-hover/tip:opacity-100 transition-opacity z-10">
          自动移除图片背景，只保留主体，让像素化效果更干净
          <div className="absolute left-1/2 -translate-x-1/2 top-full w-0 h-0 border-x-4 border-x-transparent border-t-4 border-t-gray-800" />
        </div>
      </div>
      {isPending && (
        <p className="text-xs text-gray-400 text-center">
          首次运行需下载模型（~170MB），请耐心等待
        </p>
      )}
      {isSuccess && (
        <p className="text-xs text-green-600 text-center">抠图完成，背景已移除</p>
      )}
      {error && (
        <p className="text-xs text-red-500 text-center">
          {(error as Error).message || '抠图失败，请重试'}
        </p>
      )}
    </div>
  )
}
