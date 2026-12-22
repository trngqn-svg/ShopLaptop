interface Props {
  label?: string
}

export function LoadingState({ label = 'Loading…' }: Props) {
  return (
    <div role="status" className="flex items-center justify-center gap-3 py-16 text-ink-muted">
      <span className="size-5 animate-spin rounded-full border-2 border-border border-t-primary" aria-hidden="true" />
      {label}
    </div>
  )
}
