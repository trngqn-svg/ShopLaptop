import { Gamepad2, Laptop, type LucideIcon } from 'lucide-react'
import { Button } from '../../components/Button'
import type { CategoryDto } from '../../types/catalog'

// Categories come from the database; one without an entry here just shows its name.
const ICONS: Record<string, LucideIcon | undefined> = { gaming: Gamepad2, ultrabook: Laptop }

interface Props {
  categories: CategoryDto[]
  selected: number[]
  onChange: (selected: number[]) => void
}

// Picks which part of the shop to browse: everything or one category.
export function CategoryTabs({ categories, selected, onChange }: Props) {
  // The transparent border matches the secondary variant's, so tabs keep their width when selected.
  const tab = (active: boolean) =>
    ({ variant: active ? 'primary' : 'secondary', className: active ? 'border border-transparent' : '', 'aria-pressed': active }) as const

  return (
    <div role="group" aria-label="Category" className="flex flex-wrap gap-2">
      <Button {...tab(selected.length === 0)} onClick={() => onChange([])}>
        All laptops
      </Button>
      {categories.map((c) => {
        const Icon = ICONS[c.slug]
        return (
          <Button key={c.id} {...tab(selected.includes(c.id))} onClick={() => onChange([c.id])}>
            {Icon && <Icon aria-hidden="true" className="size-5" />}
            {c.name}
          </Button>
        )
      })}
    </div>
  )
}
