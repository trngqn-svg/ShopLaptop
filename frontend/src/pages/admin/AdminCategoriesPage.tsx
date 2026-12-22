import { createCategory, deleteCategory, getCategories, updateCategory } from '../../api/categories'
import { NamedResourcePage } from './NamedResourcePage'

export function AdminCategoriesPage() {
  return <NamedResourcePage title="Categories" noun="category" queryKey="categories" list={getCategories} create={createCategory} update={updateCategory} remove={deleteCategory} />
}
