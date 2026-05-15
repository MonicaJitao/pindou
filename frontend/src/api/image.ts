import axios from 'axios'
import type { ColorStat } from './palette'

export interface UploadResponse {
  image_id: string
  width: number
  height: number
  preview_url: string
}

export interface PixelateRequest {
  board_w: number
  board_h: number
  palette_id: string
  max_colors: number
  dither: boolean
}

export interface PatternResponse {
  pattern_id: string
  source_image_id: string
  board_w: number
  board_h: number
  palette_id: string
  preview_url: string
  pixel_grid: string[][]
  color_stats: ColorStat[]
}

export interface PatternDetail {
  pattern_id: string
  source_image_id: string
  board_w: number
  board_h: number
  palette_id: string
  pixel_grid: string[][]
  color_stats: ColorStat[]
}

export const imageApi = {
  upload: (file: File): Promise<UploadResponse> => {
    const form = new FormData()
    form.append('file', file)
    return axios.post<UploadResponse>('/api/images/upload', form).then(r => r.data)
  },

  pixelate: (imageId: string, req: PixelateRequest): Promise<PatternResponse> =>
    axios
      .post<PatternResponse>(`/api/images/${imageId}/pixelate`, req)
      .then(r => r.data),

  getPattern: (patternId: string): Promise<PatternDetail> =>
    axios.get<PatternDetail>(`/api/patterns/${patternId}`).then(r => r.data),
}
