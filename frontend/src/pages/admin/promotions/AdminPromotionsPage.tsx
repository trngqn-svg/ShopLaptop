import { Plus, SearchX, TicketPercent } from 'lucide-react'
import { useId, useState } from 'react'
import { Button } from '../../../components/Button'
import { EmptyState } from '../../../components/EmptyState'
import { ErrorState } from '../../../components/ErrorState'
import { FilterTabs } from '../../../components/FilterTabs'
import { Modal } from '../../../components/Modal'
import { SearchField } from '../../../components/SearchField'
import { errorMessage } from '../../../lib/problem'
import type { PromotionDto } from '../../../types/promotions'
import { AdminPageHeader } from '../AdminPageHeader'
import { ListFooter } from '../ListFooter'
import { PromotionForm } from './PromotionForm'
import { PromotionsTable } from './PromotionsTable'
import { useAdminPromotions } from './useAdminPromotions'

export function AdminPromotionsPage() {
  const id = useId()
  const list = useAdminPromotions()
  const { promotions, set } = list
  const [dialog, setDialog] = useState<{ promotion?: PromotionDto } | null>(null)
  const [saving, setSaving] = useState(false)
  const editing = dialog?.promotion
  const close = () => setDialog(null)

  const addButton = (
    <Button onClick={() => setDialog({})}>
      <Plus aria-hidden="true" className="size-4" />
      Add code
    </Button>
  )

  const table = () => {
    if (promotions.isPending) return <PromotionsTable />
    if (!promotions.data)
      return <ErrorState title="We couldn’t load the codes" message={errorMessage(promotions.error)} onRetry={() => promotions.refetch()} retrying={promotions.isFetching} />
    const { items, totalCount, page, pageSize } = promotions.data
    if (items.length === 0)
      return list.isFiltered ? (
        <EmptyState neutral icon={SearchX} title="No matching codes found." message="Try another code or status." action={<Button variant="secondary" onClick={list.clear}>Clear filters</Button>} />
      ) : (
        <EmptyState neutral icon={TicketPercent} title="No discount codes yet" message="Add one and share it with your customers. They enter it at checkout." action={addButton} />
      )
    return (
      <>
        <PromotionsTable promotions={items} busy={promotions.isPlaceholderData} onEdit={(promotion) => setDialog({ promotion })} />
        <ListFooter page={page} pageSize={pageSize} totalCount={totalCount} unit={totalCount === 1 ? 'code' : 'codes'} onChange={(n) => set({ page: String(n) })} onPageSize={(size) => set({ pageSize: String(size) })} />
      </>
    )
  }

  return (
    <section className="flex flex-col gap-6">
      <AdminPageHeader title="Promotions" description="Discount codes customers enter at checkout." action={addButton} />
      <div className="flex flex-col gap-4">
        <FilterTabs label="Code status" tabs={list.tabs} />
        <SearchField id="promotion-q" label="Search by code" value={list.q} onSearch={(q) => set({ q })} />
        {table()}
      </div>
      <Modal wide open={dialog !== null} busy={saving} closeOnBackdrop={false} labelledBy={`${id}-title`} describedBy={`${id}-text`} onClose={close}>
        {dialog && (
          <div className="flex flex-col gap-5 p-6">
            <div>
              <h2 id={`${id}-title`} className="text-lg font-semibold">{editing ? `Edit ${editing.code}` : 'Add code'}</h2>
              <p id={`${id}-text`} className="text-sm text-ink-muted">
                {editing ? 'Changes apply to new orders only.' : 'Customers get the discount on their whole order, sale prices included.'}
              </p>
            </div>
            <PromotionForm promotion={editing} onBusyChange={setSaving} onClose={close} />
          </div>
        )}
      </Modal>
    </section>
  )
}
