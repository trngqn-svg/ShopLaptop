import { Check, ClipboardCheck, ClipboardList, PackageCheck, Truck } from 'lucide-react'
import { formatDate } from '../lib/format'
import type { OrderStatus, OrderStatusChangeDto } from '../types/orders'

const STEPS = [
  { status: 'Pending', icon: ClipboardList },
  { status: 'Confirmed', icon: ClipboardCheck },
  { status: 'Shipping', icon: Truck },
  { status: 'Delivered', icon: PackageCheck },
] as const

const circle = {
  done: 'bg-success-soft text-success',
  current: 'bg-primary text-white',
  todo: 'bg-canvas text-ink-muted inset-ring inset-ring-border',
}

interface Props {
  status: Exclude<OrderStatus, 'Cancelled'>
  history: OrderStatusChangeDto[]
  firstLabel: string
}

// The four steps of an order that was not cancelled. The status decides which are done; the history only adds the times it has.
export function OrderSteps({ status, history, firstLabel }: Props) {
  const current = STEPS.findIndex((s) => s.status === status)
  return (
    <ol className="flex flex-col sm:flex-row">
      {STEPS.map(({ status: step, icon: Icon }, i) => {
        // Delivered is the end, so it counts as done, not as in progress.
        const state = i < current || (step === status && step === 'Delivered') ? 'done' : i === current ? 'current' : 'todo'
        const change = history.find((c) => c.status === step)
        return (
          <li key={step} aria-current={i === current ? 'step' : undefined} className="relative flex flex-1 items-start gap-3 pb-6 last:pb-0 sm:flex-col sm:items-center sm:gap-2 sm:pb-0">
            {i < STEPS.length - 1 && (
              // The line to the next step: down on phones, to the right from sm up.
              <span
                aria-hidden="true"
                className={`absolute top-11 bottom-1 left-5 w-0.5 -translate-x-1/2 sm:top-5 sm:bottom-auto sm:left-[calc(50%+1.75rem)] sm:h-0.5 sm:w-[calc(100%-3.5rem)] sm:translate-x-0 ${i < current ? 'bg-success' : 'bg-border'}`}
              />
            )}
            <span className={`flex size-10 shrink-0 items-center justify-center rounded-full transition-colors duration-200 ${circle[state]}`}>
              {state === 'done' ? <Check aria-hidden="true" className="size-5" /> : <Icon aria-hidden="true" className="size-5" />}
            </span>
            <div className="flex min-h-10 min-w-0 flex-col justify-center sm:block sm:px-1 sm:text-center">
              <p className={`text-sm font-medium ${state === 'todo' ? 'text-ink-muted' : state === 'done' ? 'text-success' : 'text-primary'}`}>
                {i === 0 ? firstLabel : step}
                {state !== 'current' && <span className="sr-only">{state === 'done' ? ' (done)' : ' (not yet)'}</span>}
              </p>
              {change && (
                <p className="text-xs wrap-anywhere text-ink-muted">
                  <time dateTime={change.changedAt}>{formatDate(change.changedAt)}</time>
                  {change.changedBy && <span className="block">{change.changedBy}</span>}
                </p>
              )}
            </div>
          </li>
        )
      })}
    </ol>
  )
}
