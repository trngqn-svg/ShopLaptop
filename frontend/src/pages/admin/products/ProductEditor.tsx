import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { createProduct, updateProduct } from '../../../api/products'
import { Button } from '../../../components/Button'
import { buttonClass } from '../../../components/buttonClass'
import { ConfirmDialog } from '../../../components/ConfirmDialog'
import { ErrorState } from '../../../components/ErrorState'
import { useForm } from '../../../hooks/useForm'
import { useToast } from '../../../hooks/useToast'
import { useUnsavedChanges } from '../../../hooks/useUnsavedChanges'
import { errorMessage } from '../../../lib/problem'
import type { ProductDto } from '../../../types/catalog'
import { ProductMainFields } from './ProductMainFields'
import { ProductSideFields } from './ProductSideFields'
import { SaleForm } from './SaleForm'
import { toFormValues, toRequest, validateProduct } from './productFormValues'

const FORM_ID = 'product-form'

// Without `product` it creates a new one. The sale and, on an existing product, the stock have their own endpoints and save buttons.
export function ProductEditor({ product }: { product?: ProductDto }) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const showToast = useToast()
  const listSearch = (useLocation().state as { listSearch?: string } | null)?.listSearch ?? ''
  const listUrl = `/admin/products${listSearch}`

  // What the server has. Held here, so a background refetch does not touch the form.
  const [saved, setSaved] = useState(() => toFormValues(product))
  const [saleDirty, setSaleDirty] = useState(false)
  const { form, field, values, failure, busy } = useForm({
    initial: saved,
    validate: validateProduct,
    send: async (v) => {
      const result = product ? await updateProduct(product.id, toRequest(v, false)) : await createProduct(toRequest(v, true))
      queryClient.invalidateQueries({ queryKey: ['products'] })
      queryClient.invalidateQueries({ queryKey: ['product'] })
      if (saleDirty) {
        setSaved(v)
        showToast({ title: `${result.name} was saved`, detail: 'The sale still has unsaved changes.' })
        return
      }
      showToast({ title: `${result.name} was ${product ? 'saved' : 'added'}` })
      letGo()
      navigate(listUrl)
    },
  })
  const dirty = Object.entries(values).some(([key, value]) => value !== saved[key as keyof typeof saved])
  const { blocker, letGo } = useUnsavedChanges(dirty || saleDirty)

  const title = product ? `Edit ${product.name}` : 'Add product'
  return (
    <section className="flex flex-col gap-6 [&_:is(input,select,textarea)]:scroll-mt-20">
      <nav aria-label="Breadcrumb" className="-mb-4 text-sm text-ink-muted">
        <Link to={listUrl} className="rounded-control transition-colors duration-150 hover:text-ink">Products</Link> / <span aria-current="page">{product ? 'Edit product' : 'Add product'}</span>
      </nav>
      <div className="z-10 -mx-2 flex flex-wrap items-center justify-between gap-3 bg-canvas px-2 py-3 sm:sticky sm:top-16">
        <h1 className="min-w-0 text-2xl font-bold wrap-anywhere">{title}</h1>
        <div className="flex gap-3">
          <Link to={listUrl} className={buttonClass('secondary')}>Cancel</Link>
          <Button type="submit" form={FORM_ID} loading={busy}>{busy ? 'Saving…' : 'Save product'}</Button>
        </div>
      </div>
      {failure !== null && <ErrorState compact title="We couldn’t save the product" message={errorMessage(failure)} />}
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:grid-rows-[auto_1fr] lg:[&>form>:first-child]:row-span-2">
        <form id={FORM_ID} {...form} className="contents">
          <ProductMainFields field={field} />
          <ProductSideFields field={field} product={product} />
        </form>
        {product?.sale && <SaleForm productId={product.id} sale={product.sale} onDirtyChange={setSaleDirty} />}
      </div>
      <ConfirmDialog
        open={blocker.state === 'blocked'}
        title="Leave without saving?"
        text="Your changes on this page will be lost."
        confirmLabel="Leave page"
        cancelLabel="Keep editing"
        onConfirm={() => blocker.proceed?.()}
        onClose={() => blocker.reset?.()}
      />
    </section>
  )
}
