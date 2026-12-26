import { Shapes } from 'lucide-react'
import { createCategory, deleteCategory, getCategories, updateCategory } from '../../api/categories'
import { NamedResourcePage } from './NamedResourcePage'

export function AdminCategoriesPage() {
  return <NamedResourcePage title="Categories" label="Category" description="Manage product categories in your store." icon={Shapes} queryKey="categories" productFilter="categoryId" idOf={(p) => p.category.id} list={getCategories} create={createCategory} update={updateCategory} remove={deleteCategory} />
}
