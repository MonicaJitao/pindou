import type { ColorStat } from '../../api/palette'

interface Props {
  stats: ColorStat[]
  boardW: number
  boardH: number
}

export default function ColorStats({ stats, boardW, boardH }: Props) {
  const totalCells = boardW * boardH
  const beadCount = stats.reduce((sum, s) => sum + s.count, 0)
  const hasEmpty = beadCount < totalCells

  if (!stats.length) {
    return (
      <p className="text-sm text-gray-400">像素化后显示用色统计</p>
    )
  }

  return (
    <div className="flex flex-col gap-1">
      <p className="text-xs text-gray-500 mb-1">
        共 {stats.length} 种颜色 · {beadCount} 颗豆
        {hasEmpty && <span className="text-gray-400"> / {totalCells} 格</span>}
      </p>
      <ul className="flex flex-col gap-1 max-h-64 overflow-y-auto pr-1">
        {stats.map(s => (
          <li key={s.code} className="flex items-center gap-2 text-xs">
            <span
              className="w-4 h-4 rounded-sm shrink-0 border border-gray-200"
              style={{ backgroundColor: s.hex }}
            />
            <span className="font-mono text-gray-600 w-8 shrink-0">{s.code}</span>
            <span className="text-gray-500 flex-1 truncate">{s.name}</span>
            <span className="text-gray-700 font-medium shrink-0">{s.count}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
