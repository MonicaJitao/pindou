import { useMutation } from '@tanstack/react-query'
import { imageApi } from '../api/image'
import { useEditorStore } from '../stores/editorStore'

export function useUploadImage() {
  const setUploadedImage = useEditorStore(s => s.setUploadedImage)

  return useMutation({
    mutationFn: (file: File) => imageApi.upload(file),
    onSuccess: data => {
      setUploadedImage(data.image_id, data.preview_url, data.width, data.height)
    },
  })
}

export function usePixelate() {
  const imageId = useEditorStore(s => s.imageId)
  const paletteId = useEditorStore(s => s.paletteId)
  const boardW = useEditorStore(s => s.boardW)
  const boardH = useEditorStore(s => s.boardH)
  const maxColors = useEditorStore(s => s.maxColors)
  const dither = useEditorStore(s => s.dither)
  const setPattern = useEditorStore(s => s.setPattern)

  return useMutation({
    mutationFn: () => {
      if (!imageId) throw new Error('请先上传图片')
      return imageApi.pixelate(imageId, {
        board_w: boardW,
        board_h: boardH,
        palette_id: paletteId,
        max_colors: maxColors,
        dither,
      })
    },
    onSuccess: data => {
      setPattern(data.pattern_id, data.pixel_grid, data.color_stats, data.preview_url)
    },
  })
}
