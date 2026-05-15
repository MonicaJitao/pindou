import { useQuery } from '@tanstack/react-query'
import { Loader2 } from 'lucide-react'
import { paletteApi, type PaletteSummary } from '../../api/palette'

interface Props {
  value: string
  onChange: (paletteId: string) => void
}

export default function PaletteSelector({ value, onChange }: Props) {
  const { data: palettes, isLoading, isError } = useQuery<PaletteSummary[]>({
    queryKey: ['palettes'],
    queryFn: paletteApi.list,
    staleTime: Infinity,
  })

  if (isLoading) {
    return (
      <div className="flex items-center gap-2 text-sm text-gray-400">
        <Loader2 className="w-4 h-4 animate-spin" />
        加载调色板…
      </div>
    )
  }

  if (isError || !palettes?.length) {
    return (
      <p className="text-sm text-red-400">调色板加载失败</p>
    )
  }

  return (
    <div className="flex flex-col gap-2">
      <select
        className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm
                   focus:outline-none focus:ring-2 focus:ring-blue-500"
        value={value}
        onChange={e => onChange(e.target.value)}
      >
        {palettes.map(p => (
          <option key={p.id} value={p.id}>
            {p.name}（{p.color_count} 色）
          </option>
        ))}
      </select>
      {value && (
        <p className="text-xs text-gray-400">
          {palettes.find(p => p.id === value)?.brand}
        </p>
      )}
    </div>
  )
}
