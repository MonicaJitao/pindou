import axios from 'axios'

export interface RemoveBgResponse {
  image_id: string
  preview_url: string
}

export interface BoardSize {
  w: number
  h: number
}

export interface AnalyzeResponse {
  subject: string
  style: string
  suggested_board_size: BoardSize
  suggested_max_colors: number
  description_zh: string
}

export const aiApi = {
  removeBg: (imageId: string): Promise<RemoveBgResponse> =>
    axios.post<RemoveBgResponse>(`/api/images/${imageId}/remove-bg`).then(r => r.data),

  analyze: (imageId: string): Promise<AnalyzeResponse> =>
    axios.post<AnalyzeResponse>(`/api/images/${imageId}/analyze`).then(r => r.data),
}
