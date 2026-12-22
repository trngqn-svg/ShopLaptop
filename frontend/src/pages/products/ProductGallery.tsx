import { useState } from 'react'
import { ProductImage } from '../../components/ProductImage'

interface Props {
  name: string
  imageUrls: string[]
}

export function ProductGallery({ name, imageUrls }: Props) {
  const [active, setActive] = useState(0)
  return (
    <div className="flex flex-col gap-3">
      <ProductImage src={imageUrls[active] ?? null} alt={name} className="aspect-4/3 w-full rounded-card" />
      {imageUrls.length > 1 && (
        <ul className="flex gap-2" aria-label="Product images">
          {imageUrls.map((url, i) => (
            <li key={url + i}>
              <button
                type="button"
                onClick={() => setActive(i)}
                aria-label={`Show image ${i + 1} of ${imageUrls.length}`}
                aria-pressed={i === active}
                className={`overflow-hidden rounded-control border-2 ${i === active ? 'border-primary' : 'border-transparent'}`}
              >
                <img src={url} alt="" className="size-16 bg-canvas object-contain" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
