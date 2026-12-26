import { createBrand, deleteBrand, getBrands, updateBrand } from '../../api/brands'
import { NamedResourcePage } from './NamedResourcePage'

export function AdminBrandsPage() {
  return <NamedResourcePage title="Brands" label="Brand" queryKey="brands" productFilter="brandId" idOf={(p) => p.brand.id} list={getBrands} create={createBrand} update={updateBrand} remove={deleteBrand} />
}
