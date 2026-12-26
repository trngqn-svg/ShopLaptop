import { createBrand, deleteBrand, getBrands, updateBrand } from '../../api/brands'
import { NamedResourcePage } from './NamedResourcePage'

export function AdminBrandsPage() {
  return <NamedResourcePage title="Brands" label="Brand" description="Manage laptop brands in your product catalog." queryKey="brands" productFilter="brandId" idOf={(p) => p.brand.id} list={getBrands} create={createBrand} update={updateBrand} remove={deleteBrand} />
}
