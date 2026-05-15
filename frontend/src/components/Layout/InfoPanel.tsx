import { useQuery } from '@tanstack/react-query'
import axios from 'axios'
import { CheckCircle, XCircle, Loader2 } from 'lucide-react'
import ColorStats from '../Controls/ColorStats'
import { useEditorStore } from '../../stores/editorStore'

function HealthStatus() {
  const { data, isLoading, isError } = useQuery({
    queryKey: ['health'],
    queryFn: () => axios.get<{ status: string }>('/api/health').then(r => r.data),
    retry: 2,
    refetchInterval: 30_000,
  })

  if (isLoading) {
    return (
      <div className="flex items-center gap-2 text-sm text-gray-500">
        <Loader2 className="w-4 h-4 animate-spin" />
        连接后端中…
      </div>
    )
  }

  if (isError || data?.status !== 'ok') {
    return (
      <div className="flex items-center gap-2 text-sm text-red-500">
        <XCircle className="w-4 h-4" />
        后端未连接
      </div>
    )
  }

  return (
    <div className="flex items-center gap-2 text-sm text-green-600">
      <CheckCircle className="w-4 h-4" />
      后端已连接
    </div>
  )
}

export default function InfoPanel() {
  const colorStats = useEditorStore(s => s.colorStats)
  const boardW = useEditorStore(s => s.boardW)
  const boardH = useEditorStore(s => s.boardH)

  return (
    <aside className="w-64 bg-gray-50 border-l border-gray-200 flex flex-col gap-4 p-4 overflow-y-auto shrink-0">
      <section>
        <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
          系统状态
        </h2>
        <div className="rounded-lg bg-white border border-gray-200 p-3">
          <HealthStatus />
        </div>
      </section>

      <section>
        <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
          色号统计
        </h2>
        <div className="rounded-lg bg-white border border-gray-200 p-3">
          <ColorStats stats={colorStats} boardW={boardW} boardH={boardH} />
        </div>
      </section>

      <section>
        <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
          导出
        </h2>
        <div className="rounded-lg bg-white border border-gray-200 p-3 text-sm text-gray-400">
          {/* Agent 6: ExportPanel */}
          PNG 导出选项
        </div>
      </section>
    </aside>
  )
}
