import { createCategory, deleteCategory, getCategories, updateCategory } from '../../api/categories'
import { NamedResourcePage } from './NamedResourcePage'

export function AdminCategoriesPage() {
  return <NamedResourcePage title="Categories" label="Category" queryKey="categories" productFilter="categoryId" idOf={(p) => p.category.id} list={getCategories} create={createCategory} update={updateCategory} remove={deleteCategory} />
}
