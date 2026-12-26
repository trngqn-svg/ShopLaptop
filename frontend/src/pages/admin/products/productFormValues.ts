import type { useForm } from '../../../hooks/useForm'
import type { ProductDto, ProductRequest } from '../../../types/catalog'

// Form state is all strings (what inputs give); converted to the request shape on submit.
export type ProductFormValues = {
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
  isActive: string // 'true' or 'false'
  imageUrls: string // one URL per line
}

export type ProductFieldProps = ReturnType<typeof useForm<ProductFormValues>>['field']

export const imageUrlList = (text: string) => text.split('\n').map((u) => u.trim()).filter(Boolean)

// Catches the common mistakes before sending; the server checks every rule again (docs/api/products.md).
export function validateProduct(v: ProductFormValues): Partial<Record<keyof ProductFormValues, string>> {
  const whole = (text: string, min: number) => text.trim() !== '' && Number.isInteger(Number(text)) && Number(text) >= min
  const screen = Number(v.screenInches)
  return {
    name: v.name.trim() ? undefined : 'Enter the product name.',
    sku: v.sku.trim() ? undefined : 'Enter the SKU.',
    cpu: v.cpu.trim() ? undefined : 'Enter the CPU.',
    ramGb: whole(v.ramGb, 1) ? undefined : 'Use a whole number above 0.',
    storageGb: whole(v.storageGb, 1) ? undefined : 'Use a whole number above 0.',
    screenInches: screen >= 0.1 && screen <= 99.9 ? undefined : 'Use a size between 0.1 and 99.9.',
    imageUrls: imageUrlList(v.imageUrls).every((url) => /^https?:\/\/./i.test(url)) ? undefined : 'Each line must be a full http(s) address.',
    brandId: v.brandId ? undefined : 'Choose a brand.',
    categoryId: v.categoryId ? undefined : 'Choose a category.',
    price: whole(v.price, 1) ? undefined : 'Use a whole amount in VND, above 0.',
    stock: whole(v.stock, 0) ? undefined : 'Use a whole number, 0 or more.',
  }
}

// In the order the form shows them: a failed save moves the focus to the first wrong one.
export function toFormValues(p?: ProductDto): ProductFormValues {
  return {
    name: p?.name ?? '',
    sku: p?.sku ?? '',
    description: p?.description ?? '',
    cpu: p?.cpu ?? '',
    gpu: p?.gpu ?? '',
    ramGb: p ? String(p.ramGb) : '16',
    storageGb: p ? String(p.storageGb) : '512',
    screenInches: p ? String(p.screenInches) : '15.6',
    imageUrls: p?.imageUrls.join('\n') ?? '',
    isActive: String(p?.isActive ?? true),
    brandId: p ? String(p.brand.id) : '',
    categoryId: p ? String(p.category.id) : '',
    price: p ? String(p.price) : '',
    stock: '0',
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
    isActive: v.isActive === 'true',
    imageUrls: imageUrlList(v.imageUrls),
  }
}
