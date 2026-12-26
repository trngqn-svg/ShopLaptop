const tones = {
  success: 'bg-success-soft text-success',
  warning: 'bg-warning-soft text-warning',
  danger: 'bg-danger-soft text-danger',
  primary: 'bg-primary-soft text-primary',
  transit: 'bg-transit-soft text-transit',
  neutral: 'bg-canvas text-ink-muted inset-ring inset-ring-border',
}

export type StatusTone = keyof typeof tones

export function StatusBadge({ tone, children }: { tone: StatusTone; children: string }) {
  return <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${tones[tone]}`}>{children}</span>
}
