import { useCallback } from 'react'
import { useDropzone } from 'react-dropzone'
import { Upload, X, ImageIcon } from 'lucide-react'
import { useEditorStore } from '../../stores/editorStore'
import { useUploadImage } from '../../hooks/useImageProcess'

const ACCEPTED = { 'image/jpeg': ['.jpg', '.jpeg'], 'image/png': ['.png'], 'image/webp': ['.webp'] }

export default function DropZone() {
  const imagePreviewUrl = useEditorStore(s => s.imagePreviewUrl)
  const imageWidth = useEditorStore(s => s.imageWidth)
  const imageHeight = useEditorStore(s => s.imageHeight)
  const setUploadedImage = useEditorStore(s => s.setUploadedImage)

  const { mutate: upload, isPending, error } = useUploadImage()

  const onDrop = useCallback(
    (accepted: File[]) => {
      if (accepted[0]) upload(accepted[0])
    },
    [upload],
  )

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: ACCEPTED,
    maxFiles: 1,
    disabled: isPending,
  })

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation()
    setUploadedImage('', '', 0, 0)
  }

  if (imagePreviewUrl) {
    return (
      <div className="relative rounded-lg overflow-hidden border border-gray-200 bg-white">
        <img
          src={imagePreviewUrl}
          alt="已上传图片"
          className="w-full object-contain max-h-48"
        />
        <div className="absolute top-1 right-1 flex gap-1">
          <span className="text-xs bg-black/50 text-white rounded px-1.5 py-0.5">
            {imageWidth}×{imageHeight}
          </span>
          <button
            onClick={handleClear}
            className="bg-black/50 text-white rounded p-0.5 hover:bg-black/70"
            title="移除图片"
          >
            <X size={14} />
          </button>
        </div>
      </div>
    )
  }

  return (
    <div>
      <div
        {...getRootProps()}
        className={[
          'rounded-lg border-2 border-dashed p-6 text-center cursor-pointer transition-colors',
          isDragActive
            ? 'border-blue-400 bg-blue-50'
            : 'border-gray-300 bg-white hover:border-gray-400',
          isPending ? 'opacity-60 cursor-not-allowed' : '',
        ].join(' ')}
      >
        <input {...getInputProps()} />
        <div className="flex flex-col items-center gap-2 text-gray-400">
          {isPending ? (
            <>
              <div className="w-6 h-6 border-2 border-blue-400 border-t-transparent rounded-full animate-spin" />
              <span className="text-sm">上传中…</span>
            </>
          ) : (
            <>
              <Upload size={24} />
              <span className="text-sm">
                {isDragActive ? '松开以上传' : '拖拽或点击上传图片'}
              </span>
              <span className="text-xs text-gray-300">支持 JPG / PNG / WebP</span>
            </>
          )}
        </div>
      </div>
      {error && (
        <p className="mt-1 text-xs text-red-500">
          {(error as Error).message || '上传失败，请重试'}
        </p>
      )}
    </div>
  )
}
