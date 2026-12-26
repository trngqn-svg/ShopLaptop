import { ArrowLeft, ShieldCheck } from 'lucide-react'
import { Link } from 'react-router'

// Above the storefront header, for administrators only. It scrolls away, so the sticky header keeps its offsets.
export function AdminBar() {
  return (
    <aside aria-label="Administrator" className="bg-ink text-xs text-white sm:text-sm">
      <div className="mx-auto flex h-10 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
        <p className="flex items-center gap-2 font-medium">
          <ShieldCheck aria-hidden="true" className="size-4 max-sm:hidden" />
          Administrator Mode
        </p>
        <Link
          to="/admin"
          className="group -mr-2 inline-flex items-center gap-2 rounded-control px-2 py-1 font-medium transition duration-150 hover:bg-white/15 focus-visible:outline-white active:scale-98 motion-reduce:transition-none"
        >
          <ArrowLeft aria-hidden="true" className="size-4 transition-transform duration-150 group-hover:-translate-x-0.5 motion-reduce:transition-none" />
          Back to Admin Dashboard
        </Link>
      </div>
    </aside>
  )
}
