import { SearchX, Users } from 'lucide-react'
import { Button } from '../../../components/Button'
import { EmptyState } from '../../../components/EmptyState'
import { ErrorState } from '../../../components/ErrorState'
import { FilterTabs } from '../../../components/FilterTabs'
import { SearchField } from '../../../components/SearchField'
import { SelectField } from '../../../components/SelectField'
import { errorMessage } from '../../../lib/problem'
import { AdminPageHeader } from '../AdminPageHeader'
import { ListFooter } from '../ListFooter'
import { CustomersTable } from './CustomersTable'
import { SORT_OPTIONS, useAdminCustomers } from './useAdminCustomers'

export function AdminCustomersPage() {
  const list = useAdminCustomers()
  const { customers, set } = list

  const table = () => {
    if (customers.isPending) return <CustomersTable />
    if (!customers.data)
      return <ErrorState title="We couldn’t load the customers" message={errorMessage(customers.error)} onRetry={() => customers.refetch()} retrying={customers.isFetching} />
    const { items, totalCount } = customers.data
    if (items.length === 0)
      return list.isFiltered ? (
        <EmptyState neutral icon={SearchX} title="No matching customers found." message="Try another name, email or phone number." action={<Button variant="secondary" onClick={list.clear}>Clear filters</Button>} />
      ) : (
        <EmptyState neutral icon={Users} title="No customers yet." message="Customers show up here as soon as they create an account." />
      )
    return (
      <>
        <CustomersTable customers={items} busy={customers.isPlaceholderData} />
        <ListFooter
          page={customers.data.page}
          pageSize={customers.data.pageSize}
          totalCount={totalCount}
          unit={totalCount === 1 ? 'customer' : 'customers'}
          onChange={(page) => set({ page: String(page) })}
          onPageSize={(size) => set({ pageSize: String(size) })}
        />
      </>
    )
  }

  return (
    <section className="flex flex-col gap-6">
      <AdminPageHeader title="Customers" description="Find a customer and see what they bought." />
      <div className="flex flex-col gap-4">
        <FilterTabs label="Customer orders" tabs={list.tabs} />
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
          <SearchField id="customer-q" label="Search by name, email or phone" value={list.q} onSearch={(q) => set({ q })} />
          <SelectField id="customer-sort" label="Sort by" options={SORT_OPTIONS} value={list.sort} onChange={(e) => set({ sort: e.target.value })} className="xl:ml-auto" />
        </div>
        {table()}
      </div>
    </section>
  )
}
