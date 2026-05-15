import { Layers } from 'lucide-react'

export default function Header() {
  return (
    <header className="h-14 bg-gray-900 text-white flex items-center px-6 gap-3 shrink-0">
      <Layers className="w-6 h-6 text-indigo-400" />
      <span className="text-lg font-semibold tracking-tight">拼豆图案生成器</span>
    </header>
  )
}
