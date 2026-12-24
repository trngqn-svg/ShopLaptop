// Mirrors the DTOs in docs/api/brands.md, categories.md and products.md.
export interface BrandDto {
  id: number
  name: string
  slug: string
}

export interface CategoryDto {
  id: number
  name: string
  slug: string
}

export interface ProductSummaryDto {
  id: number
  sku: string
  name: string
  slug: string
  price: number
  stock: number
  brand: BrandDto
  category: CategoryDto
  cpu: string
  gpu: string | null
  ramGb: number
  storageGb: number
  screenInches: number
  thumbnailUrl: string | null
  isActive: boolean
}

export interface ProductDto extends ProductSummaryDto {
  description: string | null
  imageUrls: string[]
  createdAt: string
  updatedAt: string
}

export type ProductSort = 'newest' | 'price_asc' | 'price_desc' | 'name_asc'

// Query parameters of listProducts.
export interface ProductQuery {
  page?: number
  pageSize?: number
  q?: string
  brandId?: number[]
  categoryId?: number[]
  minPrice?: number
  maxPrice?: number
  cpu?: string
  gpu?: string[]
  ramGb?: number[]
  storageGb?: number[]
  sort?: ProductSort
  includeInactive?: boolean
}

// Body of createProduct / updateProduct. `stock` is used on create only (updates go through updateProductStock).
export interface ProductRequest {
  sku: string
  name: string
  description: string | null
  price: number
  stock?: number
  brandId: number
  categoryId: number
  cpu: string
  gpu: string | null
  ramGb: number
  storageGb: number
  screenInches: number
  isActive: boolean
  imageUrls: string[]
}
