import { useMutation } from '@tanstack/react-query'
import { aiApi } from '../api/ai'
import { useEditorStore } from '../stores/editorStore'

export function useRemoveBg() {
  const imageId = useEditorStore(s => s.imageId)
  const imageWidth = useEditorStore(s => s.imageWidth)
  const imageHeight = useEditorStore(s => s.imageHeight)
  const setUploadedImage = useEditorStore(s => s.setUploadedImage)

  return useMutation({
    mutationFn: () => {
      if (!imageId) throw new Error('请先上传图片')
      return aiApi.removeBg(imageId)
    },
    onSuccess: data => {
      // 用抠图后的新 image_id 替换当前图片，尺寸保持不变
      setUploadedImage(data.image_id, data.preview_url, imageWidth ?? 0, imageHeight ?? 0)
    },
  })
}

export function useAnalyzeImage() {
  const imageId = useEditorStore(s => s.imageId)
  const setBoardSize = useEditorStore(s => s.setBoardSize)
  const setMaxColors = useEditorStore(s => s.setMaxColors)
  const setAnalyzeResult = useEditorStore(s => s.setAnalyzeResult)

  return useMutation({
    mutationFn: () => {
      if (!imageId) throw new Error('请先上传图片')
      return aiApi.analyze(imageId)
    },
    onSuccess: data => {
      setAnalyzeResult(data)
      // 自动预填建议参数，用户可手动覆盖
      setBoardSize(data.suggested_board_size.w, data.suggested_board_size.h)
      setMaxColors(data.suggested_max_colors)
    },
  })
}
