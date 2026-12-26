import { Banknote, CircleX, ClipboardList, Truck, UserX } from 'lucide-react'
import { useEffect } from 'react'
import { Link, useLocation, useParams } from 'react-router'
import { ApiError } from '../../../api/client'
import { Avatar } from '../../../components/Avatar'
import { buttonClass } from '../../../components/buttonClass'
import { EmptyState } from '../../../components/EmptyState'
import { ErrorState } from '../../../components/ErrorState'
import { SkeletonBar } from '../../../components/SkeletonBar'
import { useCustomer } from '../../../hooks/useCustomers'
import { formatDate, formatPrice } from '../../../lib/format'
import { errorMessage } from '../../../lib/problem'
import { Breadcrumb } from '../Breadcrumb'
import { DetailList } from '../DetailList'
import { adminOrderGrid } from '../orders/adminOrderLayout'
import { SectionCard } from '../SectionCard'
import { StatCards } from '../StatCards'
import { CustomerOrders } from './CustomerOrders'

// /admin/customers/:id
export function AdminCustomerDetailPage() {
  const id = useParams().id!
  const customer = useCustomer(id)
  const listUrl = `/admin/customers${(useLocation().state as { listSearch?: string } | null)?.listSearch ?? ''}`

  // The list may have been scrolled down.
  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [id])

  if (customer.error instanceof ApiError && customer.error.status === 404)
    return <EmptyState neutral icon={UserX} title="Customer not found" message="There is no customer account at this address." action={<Link to={listUrl} className={buttonClass('secondary')}>Back to customers</Link>} />
  if (customer.isPending)
    return (
      <div role="status" className="flex animate-pulse flex-col gap-6 motion-reduce:animate-none">
        <span className="sr-only">Loading customer…</span>
        <SkeletonBar className="h-20 w-56" />
        <SkeletonBar className="h-20 w-full" />
        <SkeletonBar className="h-48 w-full" />
      </div>
    )
  if (!customer.data) return <ErrorState title="We couldn’t load this customer" message={errorMessage(customer.error)} onRetry={() => customer.refetch()} retrying={customer.isFetching} />

  const c = customer.data
  const { Pending, Confirmed, Shipping, Cancelled } = c.ordersByStatus
  return (
    <article className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <Breadcrumb to={listUrl} parent="Customers" current={c.fullName} />
        <div className="flex items-center gap-4">
          <Avatar name={c.fullName} src={c.avatar} size="lg" />
          <div className="min-w-0">
            <h1 className="text-2xl font-semibold wrap-anywhere">{c.fullName}</h1>
            <p className="text-sm wrap-anywhere text-ink-muted">{c.email}</p>
          </div>
        </div>
      </div>
      <StatCards
        stats={[
          { label: 'Orders', hint: 'not cancelled', value: c.orderCount, icon: ClipboardList, tone: 'bg-canvas text-ink-muted' },
          { label: 'Total Spent', hint: 'delivered', value: formatPrice(c.totalSpent), icon: Banknote, tone: 'bg-success-soft text-success' },
          { label: 'In Progress', value: Pending + Confirmed + Shipping, icon: Truck, tone: 'bg-primary-soft text-primary' },
          { label: 'Cancelled', value: Cancelled, icon: CircleX, tone: 'bg-danger-soft text-danger' },
        ]}
      />
      <div className={adminOrderGrid}>
        <CustomerOrders key={id} userId={id} />
        <SectionCard title="Account">
          <DetailList
            rows={[
              ['Email', c.email],
              ['Phone', c.phoneNumber ?? 'Not set'],
              ['Joined', c.createdAt ? formatDate(c.createdAt) : 'Unknown'],
              ['Last order', c.lastOrderAt ? formatDate(c.lastOrderAt) : 'Never'],
            ]}
          />
        </SectionCard>
      </div>
    </article>
  )
}
