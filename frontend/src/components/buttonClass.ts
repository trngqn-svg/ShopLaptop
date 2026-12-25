// Button look, shared by <Button> and by links that must look like buttons.
export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'success' | 'danger' | 'dangerGhost'

const variants: Record<ButtonVariant, string> = {
  primary: 'bg-primary text-white hover:bg-primary-hover',
  // Inset rings, not borders: a border would make these taller than the other buttons.
  secondary: 'inset-ring inset-ring-border bg-surface text-ink hover:bg-canvas',
  outline: 'inset-ring inset-ring-primary bg-surface text-primary hover:bg-primary-soft',
  ghost: 'text-primary hover:bg-primary-soft',
  success: 'bg-success-soft text-success inset-ring inset-ring-success/30 hover:inset-ring-success',
  danger: 'bg-danger text-white hover:opacity-90',
  dangerGhost: 'text-danger hover:bg-danger-soft',
}

export const buttonClass = (variant: ButtonVariant = 'primary') =>
  `inline-flex items-center justify-center gap-2 rounded-control px-4 py-2 text-sm font-medium transition duration-150 active:scale-98 motion-reduce:transition-none disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100 aria-disabled:cursor-not-allowed aria-disabled:opacity-70 aria-disabled:active:scale-100 ${variants[variant]}`
