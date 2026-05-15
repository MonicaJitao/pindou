import { useRef, useState, useCallback, useEffect } from 'react'
import { Stage, Layer, Rect, Line, Group } from 'react-konva'
import type Konva from 'konva'
import { useEditorStore } from '../../stores/editorStore'

const CELL_SIZE = 16
const EMPTY_LIGHT = '#f0f0f0'
const EMPTY_DARK = '#e0e0e0'

function emptyCellColor(row: number, col: number): string {
  return (row + col) % 2 === 0 ? EMPTY_LIGHT : EMPTY_DARK
}

interface TooltipInfo {
  x: number
  y: number
  code: string
  hex: string
  isEmpty: boolean
}

export default function PixelCanvas() {
  const pixelGrid = useEditorStore(s => s.pixelGrid)
  const colorStats = useEditorStore(s => s.colorStats)
  const zoom = useEditorStore(s => s.zoom)
  const setZoom = useEditorStore(s => s.setZoom)
  const showGrid = useEditorStore(s => s.showGrid)
  const gridColor = useEditorStore(s => s.gridColor)

  const stageRef = useRef<Konva.Stage>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const [stageSize, setStageSize] = useState({ width: 600, height: 600 })
  const [tooltip, setTooltip] = useState<TooltipInfo | null>(null)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return
    const observer = new ResizeObserver(entries => {
      const { width, height } = entries[0].contentRect
      setStageSize({ width, height })
    })
    observer.observe(container)
    return () => observer.disconnect()
  }, [])

  const colorMap = useCallback(() => {
    const map = new Map<string, string>()
    for (const stat of colorStats) {
      map.set(stat.code, stat.hex)
    }
    return map
  }, [colorStats])

  const handleWheel = useCallback(
    (e: Konva.KonvaEventObject<WheelEvent>) => {
      e.evt.preventDefault()
      const scaleBy = 1.15
      const newZoom = e.evt.deltaY < 0 ? zoom * scaleBy : zoom / scaleBy
      setZoom(newZoom)
    },
    [zoom, setZoom],
  )

  const handleMouseMove = useCallback(
    (_e: Konva.KonvaEventObject<MouseEvent>) => {
      if (!pixelGrid) return
      const stage = stageRef.current
      if (!stage) return
      const pos = stage.getPointerPosition()
      if (!pos) return

      const transform = stage.getAbsoluteTransform().copy().invert()
      const localPos = transform.point(pos)

      const col = Math.floor(localPos.x / CELL_SIZE)
      const row = Math.floor(localPos.y / CELL_SIZE)

      if (row >= 0 && row < pixelGrid.length && col >= 0 && col < pixelGrid[0].length) {
        const code = pixelGrid[row][col]
        if (code === '') {
          setTooltip({ x: pos.x + 12, y: pos.y - 28, code: '', hex: '', isEmpty: true })
        } else {
          const hex = colorMap().get(code) || '#000000'
          setTooltip({ x: pos.x + 12, y: pos.y - 28, code, hex, isEmpty: false })
        }
      } else {
        setTooltip(null)
      }
    },
    [pixelGrid, colorMap],
  )

  const handleMouseLeave = useCallback(() => setTooltip(null), [])

  if (!pixelGrid || pixelGrid.length === 0) return null

  const rows = pixelGrid.length
  const cols = pixelGrid[0].length
  const gridWidth = cols * CELL_SIZE
  const gridHeight = rows * CELL_SIZE
  const cMap = colorMap()

  return (
    <div ref={containerRef} className="w-full h-full relative">
      <Stage
        ref={stageRef}
        width={stageSize.width}
        height={stageSize.height}
        scaleX={zoom}
        scaleY={zoom}
        draggable
        onWheel={handleWheel}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        offsetX={-((stageSize.width / zoom - gridWidth) / 2)}
        offsetY={-((stageSize.height / zoom - gridHeight) / 2)}
      >
        <Layer>
          <Group>
            {pixelGrid.map((row, rowIdx) =>
              row.map((code, colIdx) => (
                <Rect
                  key={`${rowIdx}-${colIdx}`}
                  x={colIdx * CELL_SIZE}
                  y={rowIdx * CELL_SIZE}
                  width={CELL_SIZE}
                  height={CELL_SIZE}
                  fill={code === '' ? emptyCellColor(rowIdx, colIdx) : (cMap.get(code) || '#000000')}
                  listening={false}
                />
              )),
            )}
          </Group>
        </Layer>

        {showGrid && (
          <Layer listening={false}>
            {Array.from({ length: cols + 1 }, (_, i) => (
              <Line
                key={`v-${i}`}
                points={[i * CELL_SIZE, 0, i * CELL_SIZE, gridHeight]}
                stroke={gridColor}
                strokeWidth={0.5}
              />
            ))}
            {Array.from({ length: rows + 1 }, (_, i) => (
              <Line
                key={`h-${i}`}
                points={[0, i * CELL_SIZE, gridWidth, i * CELL_SIZE]}
                stroke={gridColor}
                strokeWidth={0.5}
              />
            ))}
          </Layer>
        )}
      </Stage>

      {tooltip && (
        <div
          className="absolute pointer-events-none bg-gray-900 text-white text-xs px-2 py-1 rounded shadow-lg flex items-center gap-1.5 z-50"
          style={{ left: tooltip.x, top: tooltip.y }}
        >
          {tooltip.isEmpty ? (
            <span>空（不放豆）</span>
          ) : (
            <>
              <span
                className="inline-block w-3 h-3 rounded-sm border border-white/30"
                style={{ backgroundColor: tooltip.hex }}
              />
              <span>{tooltip.code}</span>
            </>
          )}
        </div>
      )}
    </div>
  )
}

