import axios from 'axios'

export interface PaletteSummary {
  id: string
  name: string
  brand: string
  color_count: number
}

export interface PaletteColor {
  code: string
  name: string
  hex: string
  r: number
  g: number
  b: number
}

export interface ColorStat {
  code: string
  name: string
  hex: string
  count: number
}

export const paletteApi = {
  list: (): Promise<PaletteSummary[]> =>
    axios.get<PaletteSummary[]>('/api/palettes').then(r => r.data),

  colors: (paletteId: string): Promise<PaletteColor[]> =>
    axios.get<PaletteColor[]>(`/api/palettes/${paletteId}/colors`).then(r => r.data),
}
