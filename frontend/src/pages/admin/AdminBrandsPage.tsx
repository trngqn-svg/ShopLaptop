import { createBrand, deleteBrand, getBrands, updateBrand } from '../../api/brands'
import { NamedResourcePage } from './NamedResourcePage'

export function AdminBrandsPage() {
  return <NamedResourcePage title="Brands" noun="brand" queryKey="brands" list={getBrands} create={createBrand} update={updateBrand} remove={deleteBrand} />
}
