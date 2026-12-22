import { formatStorage } from '../../lib/format'
import type { ProductDto } from '../../types/catalog'

interface Props {
  product: ProductDto
}

export function SpecTable({ product }: Props) {
  const rows: [string, string][] = [
    ['Brand', product.brand.name],
    ['Category', product.category.name],
    ['CPU', product.cpu],
    ['GPU', product.gpu ?? 'Integrated'],
    ['RAM', `${product.ramGb} GB`],
    ['Storage', formatStorage(product.storageGb)],
    ['Screen', `${product.screenInches}"`],
    ['SKU', product.sku],
  ]
  return (
    <table className="w-full text-sm">
      <caption className="mb-2 text-left text-lg font-semibold">Specifications</caption>
      <tbody>
        {rows.map(([label, value]) => (
          <tr key={label} className="border-b border-border last:border-0">
            <th scope="row" className="w-32 py-2 text-left font-medium text-ink-muted">
              {label}
            </th>
            <td className="py-2">{value}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
