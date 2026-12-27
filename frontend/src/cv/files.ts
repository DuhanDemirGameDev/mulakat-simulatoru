import type { CvFormat, CvMetadata } from '@/interview/draft'

export const maxCvBytes = 5 * 1024 * 1024
const supportedTypes = {
  pdf: ['PDF', 'application/pdf'],
  docx: ['DOCX', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
} as const

export function checkCvFile(file: Pick<File, 'name' | 'type' | 'size'>): { metadata: CvMetadata } | { error: string } {
  const extension = file.name.slice(file.name.lastIndexOf('.') + 1).toLowerCase()
  const supported = Object.hasOwn(supportedTypes, extension) && file.name.lastIndexOf('.') > 0
  if (!supported) return { error: 'PDF veya DOCX biçiminde bir dosya seçin.' }

  const [format, mime]: readonly [CvFormat, string] = supportedTypes[extension as keyof typeof supportedTypes]
  const type = file.type.toLowerCase()
  if (type && type !== 'application/octet-stream' && type !== mime) {
    return { error: 'Dosya türü uzantısıyla eşleşmiyor. PDF veya DOCX biçiminde bir dosya seçin.' }
  }
  if (file.size === 0) return { error: 'Dosya boş. İçeriği olan bir dosya seçin.' }
  if (file.size > maxCvBytes) return { error: 'Dosya en fazla 5 MB (5 MiB) olabilir.' }

  return { metadata: { name: file.name, format, size: file.size } }
}

const sizeNumber = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 1 })

export function formatCvSize(size: number) {
  if (size >= 1024 ** 2) return `${sizeNumber.format(size / 1024 ** 2)} MB`
  if (size >= 1024) return `${sizeNumber.format(size / 1024)} KB`
  return `${size} bayt`
}
