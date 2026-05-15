import { create } from 'zustand'
import type { ColorStat } from '../api/palette'
import type { AnalyzeResponse } from '../api/ai'

interface CanvasState {
  zoom: number
  showGrid: boolean
  gridColor: string
  setZoom: (zoom: number) => void
  setShowGrid: (show: boolean) => void
  setGridColor: (color: string) => void
}

interface EditorState extends CanvasState {
  // 调色板
  paletteId: string
  setPaletteId: (id: string) => void

  // 豆板参数
  boardW: number
  boardH: number
  maxColors: number
  dither: boolean
  setBoardSize: (w: number, h: number) => void
  setMaxColors: (n: number) => void
  setDither: (v: boolean) => void

  // 上传图片
  imageId: string | null
  imagePreviewUrl: string | null
  imageWidth: number | null
  imageHeight: number | null
  setUploadedImage: (id: string, previewUrl: string, w: number, h: number) => void

  // 像素化结果
  patternId: string | null
  pixelGrid: string[][] | null
  colorStats: ColorStat[]
  patternPreviewUrl: string | null
  setPattern: (
    patternId: string,
    pixelGrid: string[][],
    colorStats: ColorStat[],
    previewUrl: string,
  ) => void

  // AI 分析结果
  analyzeResult: AnalyzeResponse | null
  setAnalyzeResult: (result: AnalyzeResponse | null) => void
}

export const useEditorStore = create<EditorState>(set => ({
  // 画布 UI 状态
  zoom: 1,
  showGrid: true,
  gridColor: '#cccccc',
  setZoom: zoom => set({ zoom: Math.max(0.5, Math.min(8, zoom)) }),
  setShowGrid: show => set({ showGrid: show }),
  setGridColor: color => set({ gridColor: color }),

  paletteId: 'sunmence',
  setPaletteId: id => set({ paletteId: id }),

  boardW: 29,
  boardH: 29,
  maxColors: 30,
  dither: false,
  setBoardSize: (w, h) => set({ boardW: w, boardH: h }),
  setMaxColors: n => set({ maxColors: n }),
  setDither: v => set({ dither: v }),

  imageId: null,
  imagePreviewUrl: null,
  imageWidth: null,
  imageHeight: null,
  setUploadedImage: (id, previewUrl, w, h) =>
    set({
      imageId: id,
      imagePreviewUrl: previewUrl,
      imageWidth: w,
      imageHeight: h,
      // 上传新图时清空旧 pattern
      patternId: null,
      pixelGrid: null,
      colorStats: [],
      patternPreviewUrl: null,
    }),

  patternId: null,
  pixelGrid: null,
  colorStats: [],
  patternPreviewUrl: null,
  setPattern: (patternId, pixelGrid, colorStats, previewUrl) =>
    set({ patternId, pixelGrid, colorStats, patternPreviewUrl: previewUrl }),

  analyzeResult: null,
  setAnalyzeResult: result => set({ analyzeResult: result }),
}))
