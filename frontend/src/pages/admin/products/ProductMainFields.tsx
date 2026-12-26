import { FormField } from '../../../components/FormField'
import { ProductImage } from '../../../components/ProductImage'
import { TextAreaField } from '../../../components/TextAreaField'
import type { ProductFieldProps } from './productFormValues'
import { imageUrlList } from './productFormValues'
import { SectionCard } from '../SectionCard'

export function ProductMainFields({ field }: { field: ProductFieldProps }) {
  const previews = imageUrlList(field('imageUrls').value).filter((url) => /^https?:\/\/./i.test(url))
  return (
    <div className="flex min-w-0 flex-col gap-6">
      <SectionCard title="General Information">
        <FormField id="p-name" label="Name" placeholder="e.g. ASUS ROG Strix G16" maxLength={200} {...field('name')} />
        <FormField id="p-sku" label="SKU" placeholder="e.g. G614JV" maxLength={50} {...field('sku')} />
        <TextAreaField id="p-description" label="Description (optional)" placeholder="What makes this laptop a good choice?" maxLength={5000} {...field('description')} required={false} />
      </SectionCard>
      <SectionCard title="Specifications">
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField id="p-cpu" label="CPU" placeholder="e.g. Intel Core i7-13620H" maxLength={100} {...field('cpu')} />
          <FormField id="p-gpu" label="GPU (optional)" placeholder="e.g. NVIDIA RTX 4060" maxLength={100} {...field('gpu')} required={false} />
          <FormField id="p-ram" label="RAM (GB)" type="number" min={1} placeholder="16" {...field('ramGb')} />
          <FormField id="p-storage" label="Storage (GB)" type="number" min={1} placeholder="512" {...field('storageGb')} />
          <FormField id="p-screen" label="Screen (inches)" type="number" min={0.1} max={99.9} step="0.1" placeholder="15.6" {...field('screenInches')} />
        </div>
      </SectionCard>
      <SectionCard title="Product Images">
        <TextAreaField id="p-images" label="Image URLs (optional)" placeholder="https://…" hint="One http(s) URL per line, up to 10. The first one is the thumbnail." {...field('imageUrls')} required={false} />
        {previews.length > 0 && (
          <ul aria-label="Image previews" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {previews.map((url, i) => (
              <li key={`${i}-${url}`} className="relative">
                <ProductImage src={url} alt={`Image ${i + 1}`} className="aspect-4/3 w-full rounded-control border border-border" />
                {i === 0 && <span className="absolute top-1 left-1 rounded-control bg-ink px-2 py-0.5 text-xs text-white">Thumbnail</span>}
              </li>
            ))}
          </ul>
        )}
      </SectionCard>
    </div>
  )
}
