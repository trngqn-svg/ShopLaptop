// Shows nothing when there is no active sale, or when the discount rounds down to 0%.
export function SaleBadge({ percent }: { percent: number | null }) {
  if (!percent) return null
  return (
    <span className="rounded-full bg-danger-soft px-2 py-0.5 text-sm font-medium text-danger">
      -{percent}%<span className="sr-only"> off</span>
    </span>
  )
}
