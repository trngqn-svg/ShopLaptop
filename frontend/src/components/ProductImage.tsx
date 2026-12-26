import { ImageOff } from 'lucide-react'
import { useState } from 'react'

interface Props {
  src: string | null
  alt: string
  className?: string
  thumbnail?: boolean // too small for the words "No image"
}

// Products may have no image, or a URL that no longer loads; both show a neutral placeholder.
export function ProductImage({ src, alt, className = '', thumbnail = false }: Props) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  if (!src || failedSrc === src)
    return (
      <div className={`flex items-center justify-center bg-canvas text-sm text-ink-muted ${className}`} role="img" aria-label={alt}>
        {thumbnail ? <ImageOff aria-hidden="true" className="size-5" /> : 'No image'}
      </div>
    )
  return (
    <img src={src} alt={alt} loading="lazy" onError={() => setFailedSrc(src)} className={`bg-canvas object-contain ${className}`} />
  )
}
