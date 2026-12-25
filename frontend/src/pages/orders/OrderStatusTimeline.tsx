import { Check, CircleX, ClipboardCheck, ClipboardList, PackageCheck, Truck } from 'lucide-react'
import type { OrderStatus } from '../../types/orders'

const STEPS = [
  { status: 'Pending', label: 'Order placed', icon: ClipboardList, text: 'We’ve received your order. The shop will confirm it next.' },
  { status: 'Confirmed', label: 'Confirmed', icon: ClipboardCheck, text: 'The shop has confirmed your order. Next, it goes out for delivery.' },
  { status: 'Shipping', label: 'Shipping', icon: Truck, text: 'Your order is on its way to you.' },
  { status: 'Delivered', label: 'Delivered', icon: PackageCheck, text: 'Your order has been delivered.' },
] as const

const circle = {
  done: 'bg-success-soft text-success',
  current: 'bg-primary text-white',
  todo: 'bg-canvas text-ink-muted inset-ring inset-ring-border',
}

// Built only from the order's status. The API keeps no time per step, so none is shown.
export function OrderStatusTimeline({ status }: { status: OrderStatus }) {
  const current = STEPS.findIndex((s) => s.status === status)

  return (
    <section aria-labelledby="progress-heading" className="rounded-card bg-surface p-6 shadow-card">
      <h2 id="progress-heading" className="mb-4 text-lg font-semibold">Order status</h2>
      {status === 'Cancelled' ? (
        <div className="flex items-start gap-3 text-sm">
          <CircleX aria-hidden="true" className="size-6 shrink-0 text-danger" />
          <div>
            <p className="font-semibold text-danger">Cancelled</p>
            <p className="text-ink-muted">This order was cancelled. It won’t be delivered and there is nothing to pay.</p>
          </div>
        </div>
      ) : (
        <>
          <ol className="flex flex-col sm:flex-row">
            {STEPS.map(({ status: step, label, icon: Icon }, i) => {
              // Delivered is the end, so it counts as done, not as in progress.
              const state = i < current || step === status && step === 'Delivered' ? 'done' : i === current ? 'current' : 'todo'
              return (
                <li key={step} aria-current={i === current ? 'step' : undefined} className="relative flex flex-1 items-center gap-3 pb-6 last:pb-0 sm:flex-col sm:gap-2 sm:pb-0">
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
                  <span className={`text-sm font-medium ${state === 'todo' ? 'text-ink-muted' : state === 'done' ? 'text-success' : 'text-primary'}`}>
                    {label}
                    {state !== 'current' && <span className="sr-only">{state === 'done' ? ' (done)' : ' (not yet)'}</span>}
                  </span>
                </li>
              )
            })}
          </ol>
          <p className="mt-6 text-sm text-ink-muted">{STEPS[current]?.text}</p>
        </>
      )}
    </section>
  )
}
