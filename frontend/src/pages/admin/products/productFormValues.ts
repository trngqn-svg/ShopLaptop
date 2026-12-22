import type { ProductDto, ProductRequest } from '../../../types/catalog'

// Form state is all strings (what inputs give); converted to the request shape on submit.
export interface ProductFormValues {
  sku: string
  name: string
  description: string
  price: string
  stock: string
  brandId: string
  categoryId: string
  cpu: string
  gpu: string
  ramGb: string
  storageGb: string
  screenInches: string
  isActive: boolean
  imageUrls: string // one URL per line
}

export function toFormValues(p?: ProductDto): ProductFormValues {
  return {
    sku: p?.sku ?? '',
    name: p?.name ?? '',
    description: p?.description ?? '',
    price: p ? String(p.price) : '',
    stock: '0',
    brandId: p ? String(p.brand.id) : '',
    categoryId: p ? String(p.category.id) : '',
    cpu: p?.cpu ?? '',
    gpu: p?.gpu ?? '',
    ramGb: p ? String(p.ramGb) : '16',
    storageGb: p ? String(p.storageGb) : '512',
    screenInches: p ? String(p.screenInches) : '15.6',
    isActive: p?.isActive ?? true,
    imageUrls: p?.imageUrls.join('\n') ?? '',
  }
}

// Empty numbers become NaN, which JSON sends as null, so the server reports the field as required.
export function toRequest(v: ProductFormValues, isNew: boolean): ProductRequest {
  const num = (s: string) => (s.trim() === '' ? NaN : Number(s))
  return {
    sku: v.sku,
    name: v.name,
    description: v.description.trim() || null,
    price: num(v.price),
    stock: isNew ? num(v.stock) : undefined,
    brandId: num(v.brandId),
    categoryId: num(v.categoryId),
    cpu: v.cpu,
    gpu: v.gpu.trim() || null,
    ramGb: num(v.ramGb),
    storageGb: num(v.storageGb),
    screenInches: num(v.screenInches),
    isActive: v.isActive,
    imageUrls: v.imageUrls.split('\n').map((u) => u.trim()).filter(Boolean),
  }
}
