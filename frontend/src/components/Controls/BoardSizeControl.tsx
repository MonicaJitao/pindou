import { useState } from 'react'
import { useEditorStore } from '../../stores/editorStore'

const PRESETS = [
  { label: '29×29', w: 29, h: 29 },
  { label: '48×48', w: 48, h: 48 },
  { label: '58×58', w: 58, h: 58 },
]

export default function BoardSizeControl() {
  const boardW = useEditorStore(s => s.boardW)
  const boardH = useEditorStore(s => s.boardH)
  const setBoardSize = useEditorStore(s => s.setBoardSize)
  const [showCustom, setShowCustom] = useState(false)

  const isCustom = !PRESETS.some(p => p.w === boardW && p.h === boardH)

  return (
    <div className="space-y-2">
      <div className="flex gap-1 flex-wrap">
        {PRESETS.map(p => (
          <button
            key={p.label}
            onClick={() => { setBoardSize(p.w, p.h); setShowCustom(false) }}
            className={[
              'px-2 py-1 text-xs rounded border transition-colors',
              boardW === p.w && boardH === p.h
                ? 'bg-blue-500 text-white border-blue-500'
                : 'bg-white text-gray-600 border-gray-300 hover:border-blue-400',
            ].join(' ')}
          >
            {p.label}
          </button>
        ))}
        <button
          onClick={() => setShowCustom(true)}
          className={[
            'px-2 py-1 text-xs rounded border transition-colors',
            showCustom || isCustom
              ? 'bg-blue-500 text-white border-blue-500'
              : 'bg-white text-gray-600 border-gray-300 hover:border-blue-400',
          ].join(' ')}
        >
          自定义
        </button>
      </div>

      {(showCustom || isCustom) && (
        <div className="flex items-center gap-2 text-sm">
          <label className="text-gray-500 w-6">宽</label>
          <input
            type="number"
            min={1}
            max={200}
            value={boardW}
            onChange={e => setBoardSize(Number(e.target.value) || 1, boardH)}
            className="w-16 border border-gray-300 rounded px-2 py-1 text-sm"
          />
          <label className="text-gray-500 w-6">高</label>
          <input
            type="number"
            min={1}
            max={200}
            value={boardH}
            onChange={e => setBoardSize(boardW, Number(e.target.value) || 1)}
            className="w-16 border border-gray-300 rounded px-2 py-1 text-sm"
          />
        </div>
      )}

      <p className="text-xs text-gray-400">
        当前：{boardW} × {boardH} 格（共 {boardW * boardH} 颗豆）
      </p>
    </div>
  )
}
