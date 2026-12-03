export const ACCEPTED_IMAGE_TYPES = 'image/*,.heic,.heif'

export function isHeicFile(file: File): boolean {
  const name = file.name.toLowerCase()
  return (
    name.endsWith('.heic') ||
    name.endsWith('.heif') ||
    file.type === 'image/heic' ||
    file.type === 'image/heif'
  )
}

export function isSupportedImageFile(file: File): boolean {
  return file.type.startsWith('image/') || isHeicFile(file)
}

/**
 * Tự động giải mã ảnh HEIC/HEIF từ iPhone sang JPEG để trình duyệt và AI xử lý ổn định.
 * Nếu là định dạng ảnh thông thường (PNG/JPG/WebP), trả về nguyên file ban đầu.
 */
export async function prepareImageFileForUpload(
  file: File,
  onStatus?: (message: string) => void
): Promise<File> {
  if (!isHeicFile(file)) return file

  onStatus?.(`Đang giải mã ảnh HEIC từ iPhone: ${file.name}...`)
  const { default: heic2any } = await import('heic2any')
  const convertedBlob = await heic2any({
    blob: file,
    toType: 'image/jpeg',
    quality: 0.98,
  })
  const blob = Array.isArray(convertedBlob) ? convertedBlob[0] : convertedBlob
  const newName = file.name.replace(/\.(heic|heif)$/i, '.jpg')
  return new File([blob], newName, { type: 'image/jpeg' })
}
